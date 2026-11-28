import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpCircle,
  CloudRain,
  FastForward,
  Flame,
  Gem,
  Pause,
  Play,
  RotateCcw,
  Snowflake,
  Sparkles,
  Sun,
  Trash2,
  Wind,
  Zap,
} from 'lucide-react';
import { getPhase2EnrageSkill } from '../data/bossSkills';
import { getItemById } from '../data/items';
import { getPathCells, WEATHER_META } from '../data/maps';
import { rollRandomNature } from '../data/natures';
import { getSpeciesById, WILD_ENEMIES } from '../data/pokemonRoster';
import { TYPE_META } from '../data/typeChart';
import {
  buildWaveEnemies,
  calculateDamage,
  computeTowerForm,
  getActiveMegaForm,
  getSpeciesMegaForms,
  getUpgradeCost,
  MAX_POKEMON_LEVEL,
} from '../engine/battleEngine';
import {
  BossSkill,
  GameMode,
  MapDef,
  MegaTrialDef,
  NatureDef,
  OwnedPokemon,
  PlayerSaveData,
  PokemonMove,
  PokemonType,
  Rarity,
  TargetPriority,
  WeatherType,
} from '../types/pokemon';
import { soundFX } from '../utils/sound';
import {
  renderMapAmbientEffects,
  renderStaticMapToCanvas,
} from '../utils/mapRenderer';
import {
  AttackImpactVfx,
  SkillCinematic,
  SkillParticle,
  renderAttackImpacts,
  renderAttackProjectile,
  renderSkillCinematics,
  spawnAttackImpactParticles,
  spawnSkillBurstParticles,
} from '../utils/skillVfx';
import { getPokemonSpriteUrl } from '../utils/sprite';
import { PokemonSprite } from './PokemonSprite';
import { StatChart } from './StatChart';
import { TypeBadge } from './TypeBadge';

const CUTIN_TYPE_STYLES: Record<PokemonType, string> = {
  normal: 'border-slate-400 bg-slate-900/95',
  fire: 'border-orange-400 bg-red-950/95',
  water: 'border-sky-400 bg-blue-950/95',
  grass: 'border-emerald-400 bg-emerald-950/95',
  electric: 'border-yellow-300 bg-amber-950/95',
  ice: 'border-cyan-300 bg-cyan-950/95',
  fighting: 'border-rose-400 bg-rose-950/95',
  poison: 'border-purple-400 bg-purple-950/95',
  ground: 'border-amber-400 bg-amber-950/95',
  flying: 'border-indigo-300 bg-indigo-950/95',
  psychic: 'border-pink-400 bg-pink-950/95',
  bug: 'border-lime-400 bg-lime-950/95',
  rock: 'border-yellow-500 bg-stone-900/95',
  ghost: 'border-violet-400 bg-violet-950/95',
  dragon: 'border-indigo-400 bg-indigo-950/95',
  dark: 'border-slate-500 bg-slate-950/95',
  steel: 'border-slate-300 bg-slate-900/95',
  fairy: 'border-pink-300 bg-pink-950/95',
};

const COLS = 16;
const ROWS = 10;
const TILE = 48; // 768 x 480 internal canvas
const MAX_DEPLOYED_BY_RARITY: Record<Rarity, number> = {
  common: 5,
  rare: 4,
  epic: 3,
  legendary: 3,
};
const RARITY_LABELS: Record<Rarity, { name: string; short: string; colorClass: string }> = {
  common: { name: 'Common', short: 'COM', colorClass: 'text-slate-300' },
  rare: { name: 'Rare', short: 'RAR', colorClass: 'text-sky-300' },
  epic: { name: 'Epic', short: 'EPC', colorClass: 'text-purple-300' },
  legendary: { name: 'Legendary', short: 'LEG', colorClass: 'text-amber-300' },
};

interface PlacedTower {
  id: string;
  ownedUid: string;
  gx: number;
  gy: number;
  level: number;
  nature: NatureDef;
  isMega: boolean;
  moves: PokemonMove[];
  moveIndex: number;
  moveCooldowns: Record<string, number>;
  attackCooldown: number;
  skillCooldown: number;
  megaSkillCooldown: number;
  priority: TargetPriority;
  totalDamage: number;
  kills: number;
  attackAnimTimer?: number;
  attackAngle?: number;
  skillCastTimer?: number;
  skillCastColor?: string;
  stunTimer?: number;
  stunImmuneTimer?: number;
  atkDebuffTimer?: number;
  atkDebuffRatio?: number;
}

interface PendingMovePrompt {
  towerId: string;
  towerName: string;
  spriteId: number;
  newMove: PokemonMove;
  learnLevel: number;
}

interface ActiveEnemy {
  id: string;
  name: string;
  spriteId: number;
  types: PokemonType[];
  x: number; // grid float coords
  y: number;
  waypointIdx: number;
  hp: number;
  maxHp: number;
  speed: number;
  def: number;
  spDef: number;
  rewardCash: number;
  isBoss: boolean;
  isMiniboss?: boolean;
  isEternatus?: boolean;
  isEternamax?: boolean;
  bossSkills?: BossSkill[];
  bossSkillIndex?: number;
  bossSkillCooldown?: number;
  skillWindupTimer?: number;
  pendingBossSkill?: BossSkill | null;
  shieldHp?: number;
  maxShieldHp?: number;
  shieldTimer?: number;
  hasteTimer?: number;
  hasteRatio?: number;
  armorBuffTimer?: number;
  armorBuffRatio?: number;
  phase2Triggered?: boolean;
  burnTimer: number;
  burnDps: number;
  poisonTimer: number;
  poisonDps: number;
  slowTimer: number;
  slowRatio: number;
  stunTimer: number;
  armorBreakTimer: number;
  hitFlashTimer: number;
  distanceTraveled: number;
}

interface Projectile {
  id: string;
  x: number;
  y: number;
  targetId: string;
  color: string;
  attackType: PokemonType;
  category: 'physical' | 'special';
  angle: number;
  age: number;
  trail: Array<{ x: number; y: number }>;
  speed: number;
  onHit: (enemy: ActiveEnemy) => void;
}

interface FloatingText {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

interface AoeFlash {
  x: number;
  y: number;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
}

interface WeatherParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
}

interface BattleArenaProps {
  mode: GameMode;
  map: MapDef;
  trial?: MegaTrialDef;
  save: PlayerSaveData;
  onExit: () => void;
  onUnlockPokedex: (speciesIds: number[]) => void;
  onGrantRewards: (payload: {
    gold: number;
    diamonds: number;
    clearedMapId?: string;
    clearedTrialId?: string;
    megaStoneId?: string;
    unlockMegaRing?: boolean;
    endlessWave?: number;
  }) => void;
}

export const BattleArena: React.FC<BattleArenaProps> = ({
  mode,
  map,
  trial,
  save,
  onExit,
  onUnlockPokedex,
  onGrantRewards,
}) => {
  const [weather, setWeather] = useState<WeatherType>(() =>
    trial ? trial.weather : map.weather
  );
  const weatherRef = useRef<WeatherType>(weather);
  const pathCells = useMemo(() => getPathCells(map.waypoints), [map]);

  const teamPokemon: OwnedPokemon[] = useMemo(() => {
    return save.teamUids
      .map((uid) => save.ownedPokemon.find((p) => p.uid === uid))
      .filter((p): p is OwnedPokemon => !!p);
  }, [save.teamUids, save.ownedPokemon]);

  // HUD & UI State
  const [cash, setCash] = useState<number>(mode === 'trial' ? 460 : 380);
  const [lives, setLives] = useState<number>(mode === 'endless' ? 25 : mode === 'trial' ? 12 : 20);
  const [wave, setWave] = useState<number>(0);
  const [waveActive, setWaveActive] = useState<boolean>(false);
  const [speedMult, setSpeedMult] = useState<1 | 2 | 3>(1);
  const [autoSkipWave, setAutoSkipWave] = useState<boolean>(false);
  const [autoSkill, setAutoSkill] = useState<boolean>(true);
  const [paused, setPaused] = useState<boolean>(false);
  const [gameOver, setGameOver] = useState<'none' | 'victory' | 'defeat'>('none');
  const [bannerMsg, setBannerMsg] = useState<string>('');

  const [selectedTeamUid, setSelectedTeamUid] = useState<string | null>(
    teamPokemon[0]?.uid || null
  );
  const [selectedTowerId, setSelectedTowerId] = useState<string | null>(null);
  const [towersSnapshot, setTowersSnapshot] = useState<PlacedTower[]>([]);
  const [pendingMoveQueue, setPendingMoveQueue] = useState<PendingMovePrompt[]>([]);
  const [earnedSummary, setEarnedSummary] = useState<{
    gold: number;
    diamonds: number;
    megaRing: boolean;
    stone: string;
    clearType?: 'first' | 'repeat';
  }>({ gold: 0, diamonds: 0, megaRing: false, stone: '' });
  const [skillCutIn, setSkillCutIn] = useState<{
    id: string;
    pokemonName: string;
    skillName: string;
    spriteId: number;
    type: PokemonType;
    isMega: boolean;
  } | null>(null);
  const [bossSkillCutIn, setBossSkillCutIn] = useState<{
    id: string;
    bossName: string;
    skillName: string;
    spriteId: number;
    type: PokemonType;
    description: string;
  } | null>(null);
  const [activeBossHud, setActiveBossHud] = useState<{
    name: string;
    spriteId: number;
    hp: number;
    maxHp: number;
    shieldHp: number;
    maxShieldHp: number;
    nextSkillName: string;
    cooldown: number;
    maxCooldown: number;
    isCasting: boolean;
    phase2: boolean;
    isMiniboss?: boolean;
  } | null>(null);

  // Mutable simulation refs for smooth 60fps loop
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const towersRef = useRef<PlacedTower[]>([]);
  const enemiesRef = useRef<ActiveEnemy[]>([]);
  const projectilesRef = useRef<Projectile[]>([]);
  const floatingTextsRef = useRef<FloatingText[]>([]);
  const aoeFlashesRef = useRef<AoeFlash[]>([]);
  const skillCinematicsRef = useRef<SkillCinematic[]>([]);
  const skillParticlesRef = useRef<SkillParticle[]>([]);
  const attackImpactsRef = useRef<AttackImpactVfx[]>([]);
  const shakeRef = useRef<{ time: number; intensity: number }>({ time: 0, intensity: 0 });
  const lastCutInAtRef = useRef<number>(0);
  const cutInTimerRef = useRef<number | null>(null);
  const bossCutInTimerRef = useRef<number | null>(null);
  const bossHudTickRef = useRef<number>(0);
  const spawnQueueRef = useRef<{ item: ReturnType<typeof buildWaveEnemies>[number]; delay: number }[]>([]);
  const weatherParticlesRef = useRef<WeatherParticle[]>([]);
  const spriteCacheRef = useRef<Map<number, HTMLImageElement>>(new Map());
  const mapCacheRef = useRef<HTMLCanvasElement | null>(null);
  const hoverTileRef = useRef<{ gx: number; gy: number } | null>(null);
  const selectedTeamUidRef = useRef<string | null>(selectedTeamUid);
  const isFirstMapClearRef = useRef<boolean>(!save.clearedMapIds.includes(map.id));

  const simStateRef = useRef({
    cash: mode === 'trial' ? 460 : mode === 'endless' ? 420 : 380,
    lives: mode === 'endless' ? 25 : mode === 'trial' ? 12 : 20,
    wave: 0,
    waveActive: false,
    speedMult: 1 as 1 | 2 | 3,
    autoSkipWave: false,
    autoSkill: true,
    paused: false,
    gameOver: 'none' as 'none' | 'victory' | 'defeat',
    autoSkipCountdown: 0,
    earnedGold: 0,
    earnedDiamonds: 0,
    unlockedMegaRingInRun: false,
    sandstormTick: 0,
  });

  // Sync React controls -> simStateRef
  useEffect(() => {
    weatherRef.current = weather;
  }, [weather]);
  useEffect(() => {
    const initial = trial ? trial.weather : map.weather;
    weatherRef.current = initial;
    setWeather(initial);
  }, [map, trial]);
  useEffect(() => {
    selectedTeamUidRef.current = selectedTeamUid;
  }, [selectedTeamUid]);
  useEffect(() => {
    const offscreen = document.createElement('canvas');
    offscreen.width = COLS * TILE;
    offscreen.height = ROWS * TILE;
    const offCtx = offscreen.getContext('2d');
    if (offCtx) {
      renderStaticMapToCanvas(offCtx, map, TILE);
    }
    mapCacheRef.current = offscreen;
  }, [map]);
  useEffect(() => {
    simStateRef.current.speedMult = speedMult;
  }, [speedMult]);
  useEffect(() => {
    simStateRef.current.autoSkipWave = autoSkipWave;
  }, [autoSkipWave]);
  useEffect(() => {
    simStateRef.current.autoSkill = autoSkill;
  }, [autoSkill]);
  useEffect(() => {
    simStateRef.current.paused = paused || pendingMoveQueue.length > 0;
  }, [paused, pendingMoveQueue.length]);

  const showBanner = (msg: string) => {
    setBannerMsg(msg);
    setTimeout(() => {
      setBannerMsg((prev) => (prev === msg ? '' : prev));
    }, 3200);
  };

  const getSpriteImg = (spriteId: number): HTMLImageElement | null => {
    const cache = spriteCacheRef.current;
    if (cache.has(spriteId)) {
      const img = cache.get(spriteId)!;
      return img.complete && img.naturalWidth > 0 ? img : null;
    }
    const img = new Image();
    img.src = getPokemonSpriteUrl(spriteId);
    cache.set(spriteId, img);
    return null;
  };

  // Initialize weather particles
  useEffect(() => {
    const arr: WeatherParticle[] = [];
    const count = weather === 'clear' ? 0 : 48;
    for (let i = 0; i < count; i++) {
      arr.push({
        x: Math.random() * COLS * TILE,
        y: Math.random() * ROWS * TILE,
        vx: weather === 'rain' ? -45 : weather === 'sandstorm' ? 140 : weather === 'wind' ? 190 : weather === 'hail' ? -25 : 15,
        vy: weather === 'rain' ? 280 : weather === 'hail' ? 95 : weather === 'sun' ? -28 : 20,
        size: weather === 'rain' ? 8 : weather === 'wind' ? 14 : 3,
      });
    }
    weatherParticlesRef.current = arr;
  }, [weather]);

  // Start next wave
  const startNextWave = () => {
    const st = simStateRef.current;
    if (st.waveActive || st.gameOver !== 'none') return;
    const nextWave = st.wave + 1;
    if (mode === 'normal' && nextWave > 25) return;
    if (mode === 'trial' && nextWave > 10) return;

    st.wave = nextWave;
    st.waveActive = true;
    st.autoSkipCountdown = 0;
    setWave(nextWave);
    setWaveActive(true);
    soundFX.click();

    const waveItems = buildWaveEnemies(nextWave, mode, map, trial);
    spawnQueueRef.current = waveItems.map((item, idx) => ({
      item,
      delay: idx === 0 ? 0.1 : item.isBoss ? 1.2 : mode === 'trial' ? 0.58 : 0.75,
    }));

    if (mode === 'normal' && nextWave === 10) {
      showBanner(`Warning! Wave 10 Miniboss: ${map.minibossName}!`);
    } else if (mode === 'normal' && nextWave === 25) {
      showBanner(`WAVE 25 LEGENDARY BOSS: ${map.legendaryBossName}!`);
    } else if (mode === 'endless' && nextWave === 200) {
      showBanner('WAVE 200 APEX BOSS: ETERNAMAX ETERNATUS HAS DESCENDED!');
    } else if (mode === 'endless' && nextWave === 100) {
      showBanner('FIXED WAVE 100 BOSS: ETERNATUS HAS ARRIVED!');
    } else if (mode === 'endless' && nextWave % 25 === 0) {
      showBanner(`WAVE ${nextWave} LEGENDARY BOSS APPEARED!`);
    } else if (mode === 'trial' && nextWave === 5 && trial) {
      showBanner(`TRIAL VANGUARD (Wave 5): ${map.minibossName}!`);
    } else if (mode === 'trial' && nextWave === 10 && trial) {
      showBanner(`TRIAL BOSS (${trial.recommendedPower}): ${trial.bossName}!`);
    }
  };

  // Helper: route incoming damage through enemy shield first
  const applyDamageToEnemy = (enemy: ActiveEnemy, rawDamage: number): number => {
    if (enemy.shieldHp && enemy.shieldHp > 0) {
      const absorbed = Math.min(enemy.shieldHp, rawDamage);
      enemy.shieldHp -= absorbed;
      const leftover = rawDamage - absorbed;
      enemy.hp -= leftover;
      if (enemy.shieldHp <= 0) {
        enemy.shieldHp = 0;
        enemy.shieldTimer = 0;
        floatingTextsRef.current.push({
          id: Math.random().toString(),
          x: enemy.x,
          y: enemy.y - 0.55,
          text: 'SHIELD BROKEN!',
          color: '#38bdf8',
          life: 0.9,
        });
      }
      return rawDamage;
    }
    enemy.hp -= rawDamage;
    return rawDamage;
  };

  // Trigger a tower's Active Skill (primary or Mega)
  const castTowerSkill = (
    towerId: string,
    isManual = false,
    slot: 'primary' | 'mega' = 'primary'
  ) => {
    if (simStateRef.current.gameOver !== 'none') return;
    if (isManual && simStateRef.current.paused) {
      showBanner('Unpause to cast Active Skill!');
      return;
    }
    const tower = towersRef.current.find((t) => t.id === towerId);
    if (!tower) return;
    if (tower.stunTimer && tower.stunTimer > 0) {
      if (isManual) showBanner('This Pokémon is currently stunned!');
      return;
    }
    const currentCd = slot === 'mega' ? tower.megaSkillCooldown : tower.skillCooldown;
    if (currentCd > 0) return;

    const owned = save.ownedPokemon.find((p) => p.uid === tower.ownedUid);
    if (!owned) return;
    const form = computeTowerForm(
      owned,
      tower.level,
      tower.isMega,
      weather,
      tower.nature,
      save.hasMegaRing || simStateRef.current.unlockedMegaRingInRun
    );
    const skill = slot === 'mega' ? form.megaActive : form.active;
    if (!skill) return;

    const sp = getSpeciesById(owned.speciesId)!;
    const item = getItemById(owned.equippedItemId);
    const range = form.stats.range;

    // Find best target in range
    const inRange = enemiesRef.current.filter(
      (e) => Math.hypot(e.x - (tower.gx + 0.5), e.y - (tower.gy + 0.5)) <= range + 0.4
    );
    if (inRange.length === 0) {
      if (isManual) showBanner(`No enemies in ${form.displayName}'s range!`);
      return;
    }

    const target = inRange.sort((a, b) => b.distanceTraveled - a.distanceTraveled)[0];
    const nextCd = skill.cooldown * (1 - (item?.skillHaste || 0));
    if (slot === 'mega') {
      tower.megaSkillCooldown = nextCd;
    } else {
      tower.skillCooldown = nextCd;
    }
    soundFX.skill();

    const skillCategory = skill.category ?? form.category;
    const atkStat = skillCategory === 'physical' ? form.stats.atk : form.stats.spAtk;
    const attackType = skill.type ?? form.types[0];
    const typeBoostMult = item?.typeBoost?.type === attackType ? item.typeBoost.multiplier : 1;
    const aoeRadius = Math.max(0.8, skill.aoeRadius);

    // Cinematic VFX + Particles + Screen Shake + Caster Glow
    tower.skillCastTimer = form.isMega ? 0.58 : 0.44;
    tower.skillCastColor = TYPE_META[attackType].bgHex;
    tower.attackAnimTimer = 0.2;
    tower.attackAngle = Math.atan2(target.y - (tower.gy + 0.5), target.x - (tower.gx + 0.5));

    skillCinematicsRef.current.push({
      id: `${tower.id}-${slot}-${performance.now()}`,
      casterX: tower.gx + 0.5,
      casterY: tower.gy + 0.5,
      targetX: target.x,
      targetY: target.y,
      radius: aoeRadius,
      attackType,
      skillName: skill.name,
      isMega: form.isMega || sp.rarity === 'legendary',
      life: form.isMega ? 1.05 : 0.86,
      maxLife: form.isMega ? 1.05 : 0.86,
      seed: Math.random() * 1000,
    });
    skillParticlesRef.current.push(
      ...spawnSkillBurstParticles(
        target.x,
        target.y,
        attackType,
        aoeRadius,
        form.isMega || sp.rarity === 'legendary'
      )
    );
    const shakePow = form.isMega || sp.rarity === 'legendary' ? 6 : 3.4;
    shakeRef.current = {
      time: form.isMega ? 0.3 : 0.2,
      intensity: Math.max(shakeRef.current.intensity, shakePow),
    };

    const nowMs = Date.now();
    if (isManual || ((form.isMega || sp.rarity === 'legendary') && nowMs - lastCutInAtRef.current > 2400)) {
      lastCutInAtRef.current = nowMs;
      setSkillCutIn({
        id: `${tower.id}-${slot}-${nowMs}`,
        pokemonName: form.displayName,
        skillName: skill.name,
        spriteId: form.spriteId,
        type: attackType,
        isMega: form.isMega,
      });
      if (cutInTimerRef.current) window.clearTimeout(cutInTimerRef.current);
      cutInTimerRef.current = window.setTimeout(() => {
        setSkillCutIn(null);
      }, 1250);
    }

    aoeFlashesRef.current.push({
      x: target.x,
      y: target.y,
      radius: aoeRadius,
      color: TYPE_META[attackType].bgHex,
      life: 0.35,
      maxLife: 0.35,
    });

    const hitTargets = enemiesRef.current.filter(
      (e) => Math.hypot(e.x - target.x, e.y - target.y) <= aoeRadius
    );

    const masteryMult =
      form.passive.effectType === 'type_mastery' && form.types.includes(attackType)
        ? 1 + form.passive.value
        : 1;
    const dragonFuryMult =
      form.passive.effectType === 'dragon_fury' ? 1 + form.passive.value : 1;
    const weatherPassiveBonus =
      form.passive.effectType === 'weather_boost'
        ? weather !== 'clear'
          ? form.passive.value
          : form.passive.value * 0.45
        : 0;

    for (const enemy of hitTargets) {
      const baseDefStat = skillCategory === 'physical' ? enemy.def : enemy.spDef;
      const defStat =
        enemy.armorBuffTimer && enemy.armorBuffTimer > 0
          ? Math.round(baseDefStat * (1 + (enemy.armorBuffRatio || 0.5)))
          : baseDefStat;
      const executeBonus =
        form.passive.effectType === 'execute' && enemy.hp / enemy.maxHp < 0.45
          ? 1 + form.passive.value
          : 1;
      const skillCritChance =
        0.25 + (item?.critBonus || 0) + (form.passive.effectType === 'dragon_fury' ? 0.15 : 0);
      const debuffDmgPenalty =
        tower.atkDebuffTimer && tower.atkDebuffTimer > 0
          ? -(tower.atkDebuffRatio ?? 0.3) * 0.45
          : 0;

      const { damage, effectiveness } = calculateDamage({
        attackStat: atkStat,
        attackType,
        defenderTypes: enemy.types,
        defenderDefenseStat: defStat,
        weather,
        powerMult: skill.powerMultiplier * masteryMult * dragonFuryMult * executeBonus,
        armorShredRatio: form.passive.effectType === 'armor_shred' ? form.passive.value : 0,
        armorBroken: enemy.armorBreakTimer > 0,
        isCrit: Math.random() < skillCritChance,
        superEffectiveBonus: item?.superEffectiveBonus || 0,
        typeBoostMult,
        weatherPassiveBonus,
        damageBonus: (item?.damageBonus || 0) + debuffDmgPenalty,
      });

      applyDamageToEnemy(enemy, damage);
      enemy.hitFlashTimer = 0.09;
      tower.totalDamage += damage;
      if (enemy.hp <= 0) twKillCredit(tower);
      if (attackImpactsRef.current.length < 75) {
        attackImpactsRef.current.push({
          kind: skillCategory === 'physical' ? 'slash' : 'burst',
          x: enemy.x,
          y: enemy.y,
          angle: Math.atan2(enemy.y - (tower.gy + 0.5), enemy.x - (tower.gx + 0.5)),
          attackType,
          isCrit: form.isMega,
          life: 0.24,
          maxLife: 0.24,
          seed: Math.random() * 1000,
        });
      }

      if (skill.statusEffect === 'burn') {
        enemy.burnTimer = skill.statusDuration || 3;
        enemy.burnDps = Math.max(enemy.burnDps, Math.round(damage * 0.16));
      } else if (skill.statusEffect === 'poison') {
        enemy.poisonTimer = skill.statusDuration || 3;
        enemy.poisonDps = Math.max(enemy.poisonDps, Math.round(damage * 0.15));
      } else if (skill.statusEffect === 'slow') {
        enemy.slowTimer = skill.statusDuration || 3;
        enemy.slowRatio = Math.max(enemy.slowRatio, 0.35);
      } else if (skill.statusEffect === 'stun') {
        enemy.stunTimer = Math.max(enemy.stunTimer, skill.statusDuration || 1.5);
      } else if (skill.statusEffect === 'armor_break') {
        enemy.armorBreakTimer = Math.max(enemy.armorBreakTimer, skill.statusDuration || 3.5);
      }

      floatingTextsRef.current.push({
        id: Math.random().toString(),
        x: enemy.x,
        y: enemy.y - 0.3,
        text: `${skill.name}! -${damage}${effectiveness > 1 ? ' (Super!)' : ''}`,
        color: effectiveness > 1 ? '#fde047' : '#38bdf8',
        life: 0.9,
      });
    }

    setTowersSnapshot([...towersRef.current]);
  };

  function twKillCredit(tower: PlacedTower) {
    tower.kills += 1;
  }

  // Execute a Boss Skill on the battlefield
  const executeBossSkill = (boss: ActiveEnemy, skill: BossSkill) => {
    const skillColor = TYPE_META[skill.type]?.bgHex || '#f43f5e';
    soundFX.skill();
    shakeRef.current = {
      time: boss.isMiniboss ? 0.25 : 0.38,
      intensity: Math.max(shakeRef.current.intensity, boss.isMiniboss ? 4.5 : 6.5),
    };

    skillCinematicsRef.current.push({
      id: `boss-${boss.id}-${skill.id}-${performance.now()}`,
      casterX: boss.x,
      casterY: boss.y,
      targetX: boss.x,
      targetY: boss.y,
      radius: skill.radius,
      attackType: skill.type,
      skillName: skill.name,
      isMega: !boss.isMiniboss,
      life: boss.isMiniboss ? 0.85 : 1.05,
      maxLife: boss.isMiniboss ? 0.85 : 1.05,
      seed: Math.random() * 1000,
    });
    skillParticlesRef.current.push(
      ...spawnSkillBurstParticles(boss.x, boss.y, skill.type, skill.radius, !boss.isMiniboss)
    );
    aoeFlashesRef.current.push({
      x: boss.x,
      y: boss.y,
      radius: skill.radius,
      color: skillColor,
      life: 0.45,
      maxLife: 0.45,
    });

    const nowMs = Date.now();
    setBossSkillCutIn({
      id: `${boss.id}-${skill.id}-${nowMs}`,
      bossName: boss.name,
      skillName: skill.name,
      spriteId: boss.spriteId,
      type: skill.type,
      description: skill.description,
    });
    if (bossCutInTimerRef.current) window.clearTimeout(bossCutInTimerRef.current);
    bossCutInTimerRef.current = window.setTimeout(() => {
      setBossSkillCutIn(null);
    }, 1750);

    floatingTextsRef.current.push({
      id: Math.random().toString(),
      x: boss.x,
      y: boss.y - 0.55,
      text: `${skill.name.toUpperCase()}!`,
      color: '#fda4af',
      life: 1.1,
    });

    const stunTowersInRange = (dur: number, maxCount: number) => {
      const candidates = towersRef.current
        .filter((tw) => {
          if (tw.stunImmuneTimer && tw.stunImmuneTimer > 0) return false;
          const dist = Math.hypot(tw.gx + 0.5 - boss.x, tw.gy + 0.5 - boss.y);
          return dist <= skill.radius;
        })
        .sort(
          (a, b) =>
            Math.hypot(a.gx + 0.5 - boss.x, a.gy + 0.5 - boss.y) -
            Math.hypot(b.gx + 0.5 - boss.x, b.gy + 0.5 - boss.y)
        )
        .slice(0, maxCount);

      for (const tw of candidates) {
        tw.stunTimer = Math.max(tw.stunTimer || 0, dur);
        tw.stunImmuneTimer = dur + 2.6;
        attackImpactsRef.current.push({
          kind: 'sky_bolt',
          x: tw.gx + 0.5,
          y: tw.gy + 0.5,
          angle: Math.PI / 2,
          attackType: skill.type,
          life: 0.32,
          maxLife: 0.32,
          seed: Math.random() * 1000,
        });
        floatingTextsRef.current.push({
          id: Math.random().toString(),
          x: tw.gx + 0.5,
          y: tw.gy + 0.15,
          text: 'STUNNED!',
          color: '#fde047',
          life: 0.85,
        });
      }
    };

    const weakenTowersInRange = (dur: number, ratio: number) => {
      for (const tw of towersRef.current) {
        const dist = Math.hypot(tw.gx + 0.5 - boss.x, tw.gy + 0.5 - boss.y);
        if (dist <= skill.radius) {
          tw.atkDebuffTimer = Math.max(tw.atkDebuffTimer || 0, dur);
          tw.atkDebuffRatio = Math.max(tw.atkDebuffRatio || 0, ratio);
          attackImpactsRef.current.push({
            kind: 'burst',
            x: tw.gx + 0.5,
            y: tw.gy + 0.5,
            angle: 0,
            attackType: skill.type,
            life: 0.28,
            maxLife: 0.28,
            seed: Math.random() * 1000,
          });
          floatingTextsRef.current.push({
            id: Math.random().toString(),
            x: tw.gx + 0.5,
            y: tw.gy + 0.2,
            text: 'WEAKENED!',
            color: '#fb923c',
            life: 0.85,
          });
        }
      }
    };

    if (skill.effect === 'stun_towers') {
      stunTowersInRange(skill.duration ?? 1.8, skill.maxTargets ?? 3);
    } else if (skill.effect === 'slow_towers') {
      weakenTowersInRange(skill.duration ?? 4.5, skill.value ?? 0.32);
    } else if (skill.effect === 'shield') {
      const shieldAmt = Math.round(boss.maxHp * (skill.value ?? 0.12));
      boss.shieldHp = Math.max(boss.shieldHp || 0, shieldAmt);
      boss.maxShieldHp = Math.max(boss.maxShieldHp || 0, shieldAmt);
      boss.shieldTimer = skill.duration ?? 6.5;
      boss.armorBreakTimer = 0;
      floatingTextsRef.current.push({
        id: Math.random().toString(),
        x: boss.x,
        y: boss.y - 0.25,
        text: `+${shieldAmt} SHIELD`,
        color: '#38bdf8',
        life: 0.95,
      });
    } else if (skill.effect === 'heal') {
      const healAmt = Math.round(boss.maxHp * (skill.value ?? 0.07));
      boss.hp = Math.min(boss.maxHp, boss.hp + healAmt);
      boss.burnTimer = 0;
      boss.poisonTimer = 0;
      floatingTextsRef.current.push({
        id: Math.random().toString(),
        x: boss.x,
        y: boss.y - 0.25,
        text: `+${healAmt} HP`,
        color: '#4ade80',
        life: 0.95,
      });
    } else if (skill.effect === 'haste') {
      const dur = skill.duration ?? 3.2;
      const ratio = skill.value ?? 0.45;
      boss.hasteTimer = Math.max(boss.hasteTimer || 0, dur);
      boss.hasteRatio = Math.max(boss.hasteRatio || 0, ratio);
      boss.slowTimer = 0;
      boss.stunTimer = 0;
      for (const ally of enemiesRef.current) {
        if (ally.id !== boss.id && Math.hypot(ally.x - boss.x, ally.y - boss.y) <= skill.radius) {
          ally.hasteTimer = Math.max(ally.hasteTimer || 0, dur * 0.8);
          ally.hasteRatio = Math.max(ally.hasteRatio || 0, 0.25);
          ally.slowTimer = 0;
        }
      }
    } else if (skill.effect === 'armor_fortify') {
      boss.armorBuffTimer = Math.max(boss.armorBuffTimer || 0, skill.duration ?? 5.0);
      boss.armorBuffRatio = Math.max(boss.armorBuffRatio || 0, skill.value ?? 0.6);
      boss.armorBreakTimer = 0;
      boss.burnTimer = 0;
      floatingTextsRef.current.push({
        id: Math.random().toString(),
        x: boss.x,
        y: boss.y - 0.25,
        text: 'ARMOR UP!',
        color: '#cbd5e1',
        life: 0.95,
      });
    } else if (skill.effect === 'summon') {
      const count = Math.max(1, Math.round(skill.value ?? 2));
      for (let i = 0; i < count; i++) {
        const tpl =
          WILD_ENEMIES[(Math.floor(boss.distanceTraveled) + i * 3) % WILD_ENEMIES.length];
        const escortHp = Math.max(180, Math.round(boss.maxHp * 0.042));
        const offset = (i - (count - 1) / 2) * 0.28;
        enemiesRef.current.push({
          id: `escort-${Date.now()}-${Math.random()}`,
          name: `${tpl.name} (Escort)`,
          spriteId: tpl.spriteId,
          types: tpl.types,
          x: boss.x + offset * 0.5,
          y: boss.y + offset * 0.5,
          waypointIdx: boss.waypointIdx,
          hp: escortHp,
          maxHp: escortHp,
          speed: Math.min(2.25, boss.speed * 1.4),
          def: Math.round(boss.def * 0.55),
          spDef: Math.round(boss.spDef * 0.55),
          rewardCash: 18,
          isBoss: false,
          burnTimer: 0,
          burnDps: 0,
          poisonTimer: 0,
          poisonDps: 0,
          slowTimer: 0,
          slowRatio: 0,
          stunTimer: 0,
          armorBreakTimer: 0,
          hitFlashTimer: 0,
          distanceTraveled: Math.max(0, boss.distanceTraveled - 0.2 * i),
        });
      }
    } else if (skill.effect === 'overload') {
      stunTowersInRange(skill.duration ?? 2.0, skill.maxTargets ?? 3);
      weakenTowersInRange(3.5, 0.28);
      const shieldAmt = Math.round(boss.maxHp * (skill.value ?? 0.1));
      boss.shieldHp = Math.max(boss.shieldHp || 0, shieldAmt);
      boss.maxShieldHp = Math.max(boss.maxShieldHp || 0, shieldAmt);
      boss.shieldTimer = 5.5;
      boss.hasteTimer = Math.max(boss.hasteTimer || 0, 2.5);
      boss.hasteRatio = Math.max(boss.hasteRatio || 0, 0.35);
      boss.slowTimer = 0;
    }
  };

  // Level up tower & check Lv 7 / Lv 16 evolutions
  const handleUpgradeTower = (towerId: string) => {
    const tower = towersRef.current.find((t) => t.id === towerId);
    if (!tower || tower.level >= MAX_POKEMON_LEVEL) return;
    const cost = getUpgradeCost(tower.level);
    if (simStateRef.current.cash < cost) return;
    const owned = save.ownedPokemon.find((p) => p.uid === tower.ownedUid);
    if (!owned) return;
    const sp = getSpeciesById(owned.speciesId)!;

    simStateRef.current.cash -= cost;
    setCash(simStateRef.current.cash);

    const prevLv = tower.level;
    tower.level += 1;

    const formAfter = computeTowerForm(
      owned,
      tower.level,
      tower.isMega,
      weather,
      tower.nature,
      save.hasMegaRing || simStateRef.current.unlockedMegaRingInRun
    );

    if (prevLv < 7 && tower.level >= 7 && sp.evolvesAt7) {
      soundFX.evolve();
      showBanner(`${sp.name} evolved into ${sp.evolvesAt7.name} (Lv 7)!`);
      if (sp.evolvesAt7.id !== 1300) {
        onUnlockPokedex([sp.evolvesAt7.id]);
      }
    } else if (prevLv < 16 && tower.level >= 16 && sp.evolvesAt16) {
      soundFX.evolve();
      showBanner(`${sp.evolvesAt7?.name || sp.name} evolved into ${sp.evolvesAt16.name} (Lv 16)!`);
      if (sp.evolvesAt16.id !== 1300) {
        onUnlockPokedex([sp.evolvesAt16.id]);
      }
    } else {
      soundFX.levelUp();
    }

    // Check newly learned moves at this level
    const newlyUnlocked = sp.learnset.filter(
      (entry) => entry.learnLevel > prevLv && entry.learnLevel <= tower.level
    );
    for (const entry of newlyUnlocked) {
      const alreadyHas = tower.moves.some((m) => m.id === entry.move.id);
      if (alreadyHas) continue;
      if (tower.moves.length < 4) {
        tower.moves.push(entry.move);
        showBanner(
          `${formAfter.displayName} learned ${entry.move.name} (Move ${tower.moves.length}/4)!`
        );
      } else {
        setPendingMoveQueue((q) => [
          ...q,
          {
            towerId: tower.id,
            towerName: formAfter.displayName,
            spriteId: formAfter.spriteId,
            newMove: entry.move,
            learnLevel: entry.learnLevel,
          },
        ]);
      }
    }

    setTowersSnapshot([...towersRef.current]);
  };

  const handleReplaceMove = (slotIndex: number | null) => {
    const current = pendingMoveQueue[0];
    if (!current) return;
    if (slotIndex !== null) {
      const tw = towersRef.current.find((t) => t.id === current.towerId);
      if (tw && tw.moves[slotIndex]) {
        const oldName = tw.moves[slotIndex].name;
        tw.moves[slotIndex] = current.newMove;
        delete tw.moveCooldowns[current.newMove.id];
        soundFX.levelUp();
        showBanner(`${current.towerName} forgot ${oldName} and learned ${current.newMove.name}!`);
        setTowersSnapshot([...towersRef.current]);
      }
    }
    setPendingMoveQueue((q) => q.slice(1));
  };

  // Mid-battle Mega Evolution!
  const handleMegaEvolveTower = (towerId: string) => {
    const tower = towersRef.current.find((t) => t.id === towerId);
    if (!tower || tower.isMega) return;
    const owned = save.ownedPokemon.find((p) => p.uid === tower.ownedUid);
    if (!owned) return;
    const hasRing = save.hasMegaRing || simStateRef.current.unlockedMegaRingInRun;
    const form = computeTowerForm(owned, tower.level, false, weather, tower.nature, hasRing);
    if (!form.canMegaEvolve) return;

    const megaCost = 250;
    if (simStateRef.current.cash < megaCost) {
      showBanner('Need 250₽ Battle Cash to Mega Evolve!');
      return;
    }

    simStateRef.current.cash -= megaCost;
    setCash(simStateRef.current.cash);
    tower.isMega = true;
    if (!form.active) {
      tower.skillCooldown = 0;
    }
    tower.megaSkillCooldown = 0;
    soundFX.megaEvolve();
    const sp = getSpeciesById(owned.speciesId)!;
    const matchedMega = getActiveMegaForm(sp, owned.equippedMegaStoneId);
    showBanner(
      `MEGA EVOLUTION! ${matchedMega?.name || sp.name} unlocked ${matchedMega?.active.name || 'Mega Skill'}!`
    );
    setTowersSnapshot([...towersRef.current]);
  };

  const handleSellTower = (towerId: string) => {
    const idx = towersRef.current.findIndex((t) => t.id === towerId);
    if (idx === -1) return;
    const tower = towersRef.current[idx];
    const owned = save.ownedPokemon.find((p) => p.uid === tower.ownedUid);
    const sp = owned ? getSpeciesById(owned.speciesId) : undefined;
    const refund = Math.round((sp?.deployCost || 100) * 0.7 + (tower.level - 1) * 25);
    simStateRef.current.cash += refund;
    setCash(simStateRef.current.cash);
    towersRef.current.splice(idx, 1);
    setPendingMoveQueue((q) => q.filter((p) => p.towerId !== towerId));
    setSelectedTowerId(null);
    setTowersSnapshot([...towersRef.current]);
    soundFX.click();
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = (COLS * TILE) / rect.width;
    const scaleY = (ROWS * TILE) / rect.height;
    const gx = Math.floor(((e.clientX - rect.left) * scaleX) / TILE);
    const gy = Math.floor(((e.clientY - rect.top) * scaleY) / TILE);
    if (gx >= 0 && gx < COLS && gy >= 0 && gy < ROWS) {
      hoverTileRef.current = { gx, gy };
    } else {
      hoverTileRef.current = null;
    }
  };

  const handleCanvasMouseLeave = () => {
    hoverTileRef.current = null;
  };

  // Canvas Click: Select existing tower OR place selected team Pokémon
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = (COLS * TILE) / rect.width;
    const scaleY = (ROWS * TILE) / rect.height;
    const gx = Math.floor(((e.clientX - rect.left) * scaleX) / TILE);
    const gy = Math.floor(((e.clientY - rect.top) * scaleY) / TILE);
    if (gx < 0 || gx >= COLS || gy < 0 || gy >= ROWS) return;

    // Check if clicked on an existing tower
    const existing = towersRef.current.find((t) => t.gx === gx && t.gy === gy);
    if (existing) {
      setSelectedTowerId(existing.id);
      soundFX.click();
      return;
    }

    // Cannot place on path
    if (pathCells.has(`${gx},${gy}`)) {
      setSelectedTowerId(null);
      return;
    }

    if (!selectedTeamUid) return;

    const owned = save.ownedPokemon.find((p) => p.uid === selectedTeamUid);
    if (!owned) return;
    const sp = getSpeciesById(owned.speciesId);
    if (!sp) return;

    const perPokeLimit = MAX_DEPLOYED_BY_RARITY[sp.rarity];
    const deployedForPoke = towersRef.current.filter(
      (t) => t.ownedUid === owned.uid
    ).length;
    if (deployedForPoke >= perPokeLimit) {
      showBanner(
        `Maximum ${perPokeLimit} ${sp.name} can be deployed on the field!`
      );
      return;
    }

    if (simStateRef.current.cash < sp.deployCost) {
      showBanner(`Not enough Battle Cash (needs ${sp.deployCost}₽)!`);
      return;
    }

    const rolledNature = rollRandomNature();
    const initialMoves = sp.learnset
      .filter((entry) => entry.learnLevel <= 1)
      .map((entry) => entry.move)
      .slice(0, 4);

    const newTower: PlacedTower = {
      id: `tw-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      ownedUid: owned.uid,
      gx,
      gy,
      level: 1,
      nature: rolledNature,
      isMega: false,
      moves: initialMoves.length > 0 ? initialMoves : sp.learnset.slice(0, 2).map((e) => e.move),
      moveIndex: 0,
      moveCooldowns: {},
      attackCooldown: 0.25,
      skillCooldown: 4.0,
      megaSkillCooldown: 4.0,
      priority: 'first',
      totalDamage: 0,
      kills: 0,
    };

    simStateRef.current.cash -= sp.deployCost;
    setCash(simStateRef.current.cash);
    towersRef.current.push(newTower);
    setTowersSnapshot([...towersRef.current]);
    setSelectedTowerId(newTower.id);
    soundFX.click();
    showBanner(`Deployed ${sp.name} (${rolledNature.name}: ${rolledNature.description})`);
  };

  // Main 60FPS Game Loop + Canvas Renderer
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let spawnTimer = 0;

    const step = (now: number) => {
      const rawDt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const st = simStateRef.current;
      const dt = st.paused || st.gameOver !== 'none' ? 0 : rawDt * st.speedMult;

      // 1. Update Weather Particles
      for (const wp of weatherParticlesRef.current) {
        wp.x += wp.vx * rawDt * st.speedMult;
        wp.y += wp.vy * rawDt * st.speedMult;
        if (wp.x < 0) wp.x += COLS * TILE;
        if (wp.x > COLS * TILE) wp.x -= COLS * TILE;
        if (wp.y < 0) wp.y += ROWS * TILE;
        if (wp.y > ROWS * TILE) wp.y -= ROWS * TILE;
      }

      if (dt > 0) {
        // 2. Spawn queue
        if (st.waveActive && spawnQueueRef.current.length > 0) {
          spawnTimer += dt;
          if (spawnTimer >= spawnQueueRef.current[0].delay) {
            spawnTimer = 0;
            const { item } = spawnQueueRef.current.shift()!;
            const start = map.waypoints[0];
            if (mode === 'endless' && item.isBoss) {
              const allWeathers: WeatherType[] = [
                'clear',
                'sun',
                'rain',
                'sandstorm',
                'hail',
                'wind',
              ];
              const candidates = allWeathers.filter((w) => w !== weatherRef.current);
              const nextWeather =
                candidates[Math.floor(Math.random() * candidates.length)] || 'wind';
              weatherRef.current = nextWeather;
              setWeather(nextWeather);
              showBanner(
                `${item.name} shifted the weather to ${WEATHER_META[nextWeather].vnName}! (${WEATHER_META[nextWeather].shortEffect})`
              );
              floatingTextsRef.current.push({
                id: Math.random().toString(),
                x: start.x + 0.5,
                y: Math.max(0.6, start.y),
                text: `WEATHER: ${WEATHER_META[nextWeather].vnName.toUpperCase()}`,
                color: WEATHER_META[nextWeather].badgeColor,
                life: 1.6,
              });
            }
            enemiesRef.current.push({
              id: `en-${Date.now()}-${Math.random()}`,
              name: item.name,
              spriteId: item.spriteId,
              types: item.types,
              x: start.x + 0.5,
              y: start.y + 0.5,
              waypointIdx: 1,
              hp: item.maxHp,
              maxHp: item.maxHp,
              speed: item.speed,
              def: item.def,
              spDef: item.spDef,
              rewardCash: item.rewardCash,
              isBoss: item.isBoss,
              isMiniboss: item.isMiniboss,
              isEternatus: item.isEternatus,
              isEternamax: item.isEternamax,
              bossSkills: item.bossSkills,
              bossSkillIndex: 0,
              bossSkillCooldown: item.isBoss ? (item.isMiniboss ? 4.4 : 3.6) : 0,
              skillWindupTimer: 0,
              pendingBossSkill: null,
              shieldHp: 0,
              maxShieldHp: 0,
              shieldTimer: 0,
              hasteTimer: 0,
              hasteRatio: 0,
              armorBuffTimer: 0,
              armorBuffRatio: 0,
              phase2Triggered: false,
              burnTimer: 0,
              burnDps: 0,
              poisonTimer: 0,
              poisonDps: 0,
              slowTimer: 0,
              slowRatio: 0,
              stunTimer: 0,
              armorBreakTimer: 0,
              hitFlashTimer: 0,
              distanceTraveled: 0,
            });
          }
        }

        // Sandstorm chip damage
        if (weatherRef.current === 'sandstorm' && enemiesRef.current.length > 0) {
          st.sandstormTick += dt;
          if (st.sandstormTick >= 1.0) {
            st.sandstormTick = 0;
            for (const en of enemiesRef.current) {
              const immune =
                en.types.includes('rock') ||
                en.types.includes('ground') ||
                en.types.includes('steel');
              if (!immune) {
                const ratio = en.isBoss ? 0.004 : 0.015;
                applyDamageToEnemy(en, Math.max(3, Math.round(en.maxHp * ratio)));
              }
            }
          }
        }

        // 3. Update Enemies & Boss Skills
        const remainingEnemies: ActiveEnemy[] = [];
        for (const en of enemiesRef.current) {
          if (en.burnTimer > 0) {
            en.burnTimer -= dt;
            applyDamageToEnemy(en, en.burnDps * dt);
          }
          if (en.poisonTimer > 0) {
            en.poisonTimer -= dt;
            applyDamageToEnemy(en, en.poisonDps * dt);
          }
          if (en.slowTimer > 0) en.slowTimer -= dt;
          if (en.stunTimer > 0) en.stunTimer -= dt;
          if (en.armorBreakTimer > 0) en.armorBreakTimer -= dt;
          if (en.hitFlashTimer > 0) en.hitFlashTimer = Math.max(0, en.hitFlashTimer - dt);
          if (en.hasteTimer && en.hasteTimer > 0) en.hasteTimer = Math.max(0, en.hasteTimer - dt);
          if (en.armorBuffTimer && en.armorBuffTimer > 0) {
            en.armorBuffTimer = Math.max(0, en.armorBuffTimer - dt);
          }
          if (en.shieldTimer && en.shieldTimer > 0) {
            en.shieldTimer = Math.max(0, en.shieldTimer - dt);
            if (en.shieldTimer <= 0) {
              en.shieldHp = 0;
            }
          }

          // Check death
          if (en.hp <= 0) {
            st.cash += en.rewardCash;
            setCash(st.cash);

            // Boss reward handling
            if (en.isBoss) {
              if (mode === 'endless') {
                if (en.isEternamax) {
                  st.earnedGold += 5000;
                  st.earnedDiamonds += 2500;
                  onGrantRewards({
                    gold: 5000,
                    diamonds: 2500,
                    endlessWave: st.wave,
                  });
                  showBanner('ETERNAMAX ETERNATUS DEFEATED! +5,000 GOLD + 2,500 💎!');
                } else if (en.isEternatus) {
                  st.unlockedMegaRingInRun = true;
                  st.earnedGold += 2500;
                  st.earnedDiamonds += 1200;
                  onGrantRewards({
                    gold: 2500,
                    diamonds: 1200,
                    unlockMegaRing: true,
                    endlessWave: st.wave,
                  });
                  showBanner('ETERNATUS DEFEATED! UNLOCKED MEGA RING + 2,500 GOLD + 1,200 💎!');
                } else {
                  const bossGold = 250 + st.wave * 6;
                  const bossDia = 120 + st.wave * 3;
                  st.earnedGold += bossGold;
                  st.earnedDiamonds += bossDia;
                  onGrantRewards({
                    gold: bossGold,
                    diamonds: bossDia,
                    endlessWave: st.wave,
                  });
                  showBanner(`Defeated ${en.name}: +${bossGold} Gold & +${bossDia} 💎!`);
                }
              }
            }
            continue;
          }

          // Boss Phase 2 Enrage check (Major bosses <= 50% HP)
          if (
            en.isBoss &&
            !en.isMiniboss &&
            !en.phase2Triggered &&
            en.hp <= en.maxHp * 0.5
          ) {
            en.phase2Triggered = true;
            executeBossSkill(en, getPhase2EnrageSkill(en.types));
            if (en.bossSkillCooldown !== undefined) {
              en.bossSkillCooldown = Math.max(2.5, en.bossSkillCooldown * 0.85);
            }
          }

          // Boss Active Skill Telegraph & Execution
          if (en.isBoss && en.bossSkills && en.bossSkills.length > 0) {
            if (en.skillWindupTimer && en.skillWindupTimer > 0) {
              en.skillWindupTimer -= dt;
              if (en.skillWindupTimer <= 0 && en.pendingBossSkill) {
                const toCast = en.pendingBossSkill;
                en.pendingBossSkill = null;
                en.skillWindupTimer = 0;
                executeBossSkill(en, toCast);
                const nextIdx = ((en.bossSkillIndex ?? 0) + 1) % en.bossSkills.length;
                en.bossSkillIndex = nextIdx;
                const nextCd = en.bossSkills[nextIdx].cooldown * (en.phase2Triggered ? 0.86 : 1);
                en.bossSkillCooldown = nextCd;
              }
            } else if (en.stunTimer <= 0) {
              en.bossSkillCooldown = Math.max(0, (en.bossSkillCooldown ?? 5) - dt);
              if (en.bossSkillCooldown <= 0) {
                const idx = (en.bossSkillIndex ?? 0) % en.bossSkills.length;
                en.pendingBossSkill = en.bossSkills[idx];
                en.skillWindupTimer = 0.85;
              }
            }
          }

          // Move toward waypoint
          if (en.stunTimer <= 0 && en.waypointIdx < map.waypoints.length) {
            const targetWp = map.waypoints[en.waypointIdx];
            const tx = targetWp.x + 0.5;
            const ty = targetWp.y + 0.5;
            const dx = tx - en.x;
            const dy = ty - en.y;
            const dist = Math.hypot(dx, dy);

            // Check slow aura from nearby towers + hail weather
            let auraSlow = weatherRef.current === 'hail' ? 0.12 : 0;
            for (const tw of towersRef.current) {
              const owned = save.ownedPokemon.find((p) => p.uid === tw.ownedUid);
              if (!owned) continue;
              const form = computeTowerForm(
                owned,
                tw.level,
                tw.isMega,
                weatherRef.current,
                tw.nature,
                save.hasMegaRing || st.unlockedMegaRingInRun
              );
              if (form.passive.effectType === 'slow_aura') {
                if (Math.hypot(en.x - (tw.gx + 0.5), en.y - (tw.gy + 0.5)) <= form.stats.range + 0.3) {
                  auraSlow = Math.max(auraSlow, form.passive.value);
                }
              }
            }

            const totalSlow =
              en.hasteTimer && en.hasteTimer > 0
                ? 0
                : Math.min(0.65, Math.max(en.slowTimer > 0 ? en.slowRatio : 0, auraSlow));
            const hasteMult = en.hasteTimer && en.hasteTimer > 0 ? 1 + (en.hasteRatio || 0.4) : 1;
            const moveStep = en.speed * hasteMult * (1 - totalSlow) * dt;

            if (dist <= moveStep) {
              en.x = tx;
              en.y = ty;
              en.distanceTraveled += dist;
              en.waypointIdx += 1;
            } else {
              en.x += (dx / dist) * moveStep;
              en.y += (dy / dist) * moveStep;
              en.distanceTraveled += moveStep;
            }
          }

          // Reached goal?
          if (en.waypointIdx >= map.waypoints.length) {
            const lifeLoss = en.isBoss ? 5 : 1;
            st.lives = Math.max(0, st.lives - lifeLoss);
            setLives(st.lives);
            if (st.lives <= 0) {
              st.gameOver = 'defeat';
              setGameOver('defeat');
              soundFX.defeat();
              if (mode === 'endless') {
                onGrantRewards({ gold: 0, diamonds: 0, endlessWave: st.wave });
              }
              setEarnedSummary({
                gold: st.earnedGold,
                diamonds: st.earnedDiamonds,
                megaRing: st.unlockedMegaRingInRun,
                stone: '',
              });
            }
            continue;
          }

          remainingEnemies.push(en);
        }
        enemiesRef.current = remainingEnemies;

        // 4. Update Towers & Attack
        for (const tw of towersRef.current) {
          const owned = save.ownedPokemon.find((p) => p.uid === tw.ownedUid);
          if (!owned) continue;
          const sp = getSpeciesById(owned.speciesId);
          if (!sp) continue;

          const form = computeTowerForm(
            owned,
            tw.level,
            tw.isMega,
            weatherRef.current,
            tw.nature,
            save.hasMegaRing || st.unlockedMegaRingInRun
          );

          // Nearby aura buffs from other towers
          let speedAuraBonus = weatherRef.current === 'wind' ? 0.1 : 0;
          let critAuraBonus = 0;
          for (const other of towersRef.current) {
            const otherOwned = save.ownedPokemon.find((p) => p.uid === other.ownedUid);
            if (!otherOwned) continue;
            const otherForm = computeTowerForm(
              otherOwned,
              other.level,
              other.isMega,
              weatherRef.current,
              other.nature,
              save.hasMegaRing || st.unlockedMegaRingInRun
            );
            const dist = Math.hypot(other.gx - tw.gx, other.gy - tw.gy);
            if (dist <= 3.2) {
              if (otherForm.passive.effectType === 'speed_aura') {
                speedAuraBonus = Math.max(speedAuraBonus, otherForm.passive.value);
              }
              if (otherForm.passive.effectType === 'crit_aura') {
                critAuraBonus = Math.max(critAuraBonus, otherForm.passive.value);
              }
            }
          }

          tw.attackCooldown = Math.max(0, tw.attackCooldown - dt);
          tw.skillCooldown = Math.max(0, tw.skillCooldown - dt);
          tw.megaSkillCooldown = Math.max(0, tw.megaSkillCooldown - dt);
          if (tw.stunTimer && tw.stunTimer > 0) {
            tw.stunTimer = Math.max(0, tw.stunTimer - dt);
          }
          if (tw.stunImmuneTimer && tw.stunImmuneTimer > 0) {
            tw.stunImmuneTimer = Math.max(0, tw.stunImmuneTimer - dt);
          }
          if (tw.atkDebuffTimer && tw.atkDebuffTimer > 0) {
            tw.atkDebuffTimer = Math.max(0, tw.atkDebuffTimer - dt);
          }
          for (const mvId of Object.keys(tw.moveCooldowns)) {
            if (tw.moveCooldowns[mvId] > 0) {
              tw.moveCooldowns[mvId] = Math.max(0, tw.moveCooldowns[mvId] - dt);
            }
          }
          if (tw.attackAnimTimer && tw.attackAnimTimer > 0) {
            tw.attackAnimTimer = Math.max(0, tw.attackAnimTimer - dt);
          }
          if (tw.skillCastTimer && tw.skillCastTimer > 0) {
            tw.skillCastTimer = Math.max(0, tw.skillCastTimer - dt);
          }

          // Stunned towers cannot attack or cast skills
          if (tw.stunTimer && tw.stunTimer > 0) {
            continue;
          }

          const item = getItemById(owned.equippedItemId);
          const range = form.stats.range;
          const tx = tw.gx + 0.5;
          const ty = tw.gy + 0.5;

          const targets = enemiesRef.current.filter(
            (e) => Math.hypot(e.x - tx, e.y - ty) <= range
          );

          if (targets.length > 0) {
            // Auto skills (Legendaries & Mega Evolutions)
            if (st.autoSkill && form.active && tw.skillCooldown <= 0) {
              castTowerSkill(tw.id, false, 'primary');
            }
            if (st.autoSkill && form.megaActive && tw.megaSkillCooldown <= 0) {
              castTowerSkill(tw.id, false, 'mega');
            }

            if (tw.attackCooldown <= 0) {
              // Pick next off-cooldown move from the tower's move rotation
              let chosenMoveIdx = -1;
              for (let offset = 0; offset < tw.moves.length; offset++) {
                const idx = (tw.moveIndex + offset) % tw.moves.length;
                const candidate = tw.moves[idx];
                if ((tw.moveCooldowns[candidate.id] || 0) <= 0) {
                  chosenMoveIdx = idx;
                  break;
                }
              }
              if (chosenMoveIdx === -1) {
                tw.attackCooldown = 0.08;
                continue;
              }

              // Pick target based on priority
              let chosen = targets[0];
              if (tw.priority === 'first') {
                chosen = targets.reduce((a, b) =>
                  b.distanceTraveled > a.distanceTraveled ? b : a
                );
              } else if (tw.priority === 'strongest') {
                chosen = targets.reduce((a, b) => (b.hp > a.hp ? b : a));
              } else {
                chosen = targets.reduce((a, b) =>
                  Math.hypot(b.x - tx, b.y - ty) < Math.hypot(a.x - tx, a.y - ty) ? b : a
                );
              }

              const activeMove = tw.moves[chosenMoveIdx];
              tw.moveIndex = (chosenMoveIdx + 1) % tw.moves.length;
              const debuffPenalty =
                tw.atkDebuffTimer && tw.atkDebuffTimer > 0 ? tw.atkDebuffRatio ?? 0.3 : 0;
              const debuffSlowMult = debuffPenalty > 0 ? 1 / Math.max(0.4, 1 - debuffPenalty) : 1;

              tw.moveCooldowns[activeMove.id] =
                activeMove.cooldown * (1 - (item?.skillHaste || 0)) * debuffSlowMult;

              const baseCd = Math.max(0.65, 1.30 - (tw.level - 1) * 0.02 - (tw.isMega ? 0.12 : 0));
              const speedFactor = 1 + speedAuraBonus;
              const minCd = speedAuraBonus > 0 ? 0.45 : 0.58;
              tw.attackCooldown = Math.max(minCd, baseCd / speedFactor) * debuffSlowMult;

              const moveCategory = activeMove ? activeMove.category : sp.category;
              const atkStat = moveCategory === 'physical' ? form.stats.atk : form.stats.spAtk;
              let attackType = activeMove ? activeMove.type : form.types[0];
              if (activeMove?.id === 'weather_ball' && sp.weatherTransform) {
                attackType = form.types[0];
              }
              const typeBoostMult =
                item?.typeBoost?.type === attackType ? item.typeBoost.multiplier : 1;

              const critChance =
                0.08 +
                critAuraBonus +
                (item?.critBonus || 0) +
                (activeMove?.critBonus || 0) +
                (form.passive.effectType === 'dragon_fury' ? 0.15 : 0);

              const delivery =
                activeMove?.delivery || (moveCategory === 'physical' ? 'melee' : 'projectile');
              const hits = activeMove?.hitCount || 1;
              const weatherBallMult =
                activeMove?.id === 'weather_ball' && weatherRef.current !== 'clear' ? 1.25 : 1;

              const applyHit = (enemy: ActiveEnemy, mult = 1.0, showMoveName = false) => {
                const isCrit = Math.random() < critChance;
                const baseDefStat = moveCategory === 'physical' ? enemy.def : enemy.spDef;
                const defStat =
                  enemy.armorBuffTimer && enemy.armorBuffTimer > 0
                    ? Math.round(baseDefStat * (1 + (enemy.armorBuffRatio || 0.5)))
                    : baseDefStat;
                const executeBonus =
                  form.passive.effectType === 'execute' && enemy.hp / enemy.maxHp < 0.45
                    ? 1 + form.passive.value
                    : 1;

                const movePower = activeMove ? activeMove.powerMultiplier : 1.0;
                const masteryMult =
                  form.passive.effectType === 'type_mastery' && form.types.includes(attackType)
                    ? 1 + form.passive.value
                    : 1;
                const dragonFuryMult =
                  form.passive.effectType === 'dragon_fury' ? 1 + form.passive.value : 1;
                const weatherPassiveBonus =
                  form.passive.effectType === 'weather_boost'
                    ? weatherRef.current !== 'clear'
                      ? form.passive.value
                      : form.passive.value * 0.45
                    : 0;
                const debuffDmgPenalty = debuffPenalty > 0 ? -debuffPenalty * 0.45 : 0;

                const { damage, effectiveness } = calculateDamage({
                  attackStat: atkStat,
                  attackType,
                  defenderTypes: enemy.types,
                  defenderDefenseStat: defStat,
                  weather: weatherRef.current,
                  powerMult:
                    mult *
                    movePower *
                    weatherBallMult *
                    executeBonus *
                    masteryMult *
                    dragonFuryMult,
                  armorShredRatio: form.passive.effectType === 'armor_shred' ? form.passive.value : 0,
                  armorPierce: activeMove?.armorPierce || 0,
                  armorBroken: enemy.armorBreakTimer > 0,
                  isCrit,
                  superEffectiveBonus: item?.superEffectiveBonus || 0,
                  typeBoostMult,
                  weatherPassiveBonus,
                  damageBonus: (item?.damageBonus || 0) + debuffDmgPenalty,
                });

                applyDamageToEnemy(enemy, damage);
                enemy.hitFlashTimer = 0.09;
                tw.totalDamage += damage;
                if (enemy.hp <= 0) tw.kills += 1;

                if (showMoveName || isCrit) {
                  const impactAngle = Math.atan2(enemy.y - ty, enemy.x - tx);
                  attackImpactsRef.current.push({
                    kind: moveCategory === 'physical' ? 'slash' : 'burst',
                    x: enemy.x,
                    y: enemy.y,
                    angle: impactAngle,
                    attackType,
                    isCrit,
                    life: isCrit ? 0.3 : 0.22,
                    maxLife: isCrit ? 0.3 : 0.22,
                    seed: Math.random() * 1000,
                  });
                  if (skillParticlesRef.current.length < 280) {
                    skillParticlesRef.current.push(
                      ...spawnAttackImpactParticles(enemy.x, enemy.y, attackType, isCrit)
                    );
                  }
                }

                if (form.passive.effectType === 'burn_hit') {
                  enemy.burnTimer = Math.max(enemy.burnTimer, 2.5);
                  enemy.burnDps = Math.max(enemy.burnDps, Math.round(damage * form.passive.value));
                }
                if (form.passive.effectType === 'poison_hit') {
                  enemy.poisonTimer = Math.max(enemy.poisonTimer, 2.5);
                  enemy.poisonDps = Math.max(enemy.poisonDps, Math.round(damage * form.passive.value));
                }
                if (item?.slowOnHit) {
                  enemy.slowTimer = Math.max(enemy.slowTimer, 1.5);
                  enemy.slowRatio = Math.max(enemy.slowRatio, item.slowOnHit);
                }

                // Move-specific status effect
                if (
                  activeMove?.statusEffect &&
                  Math.random() < (activeMove.statusChance ?? 1)
                ) {
                  const dur = activeMove.statusDuration || 2;
                  if (activeMove.statusEffect === 'burn') {
                    enemy.burnTimer = Math.max(enemy.burnTimer, dur);
                    enemy.burnDps = Math.max(enemy.burnDps, Math.round(damage * 0.16));
                  } else if (activeMove.statusEffect === 'poison') {
                    enemy.poisonTimer = Math.max(enemy.poisonTimer, dur);
                    enemy.poisonDps = Math.max(enemy.poisonDps, Math.round(damage * 0.15));
                  } else if (activeMove.statusEffect === 'slow') {
                    enemy.slowTimer = Math.max(enemy.slowTimer, dur);
                    enemy.slowRatio = Math.max(enemy.slowRatio, 0.3);
                  } else if (activeMove.statusEffect === 'stun') {
                    enemy.stunTimer = Math.max(enemy.stunTimer, dur);
                  } else if (activeMove.statusEffect === 'armor_break') {
                    enemy.armorBreakTimer = Math.max(enemy.armorBreakTimer, dur);
                  }
                }

                soundFX.hit(effectiveness > 1);

                floatingTextsRef.current.push({
                  id: Math.random().toString(),
                  x: enemy.x + (Math.random() - 0.5) * 0.25,
                  y: enemy.y - 0.2 - (Math.random() * 0.12),
                  text: `${showMoveName && activeMove ? `${activeMove.name} ` : ''}${damage}${isCrit ? '!' : ''}${effectiveness > 1 ? ' ▲' : effectiveness < 1 ? ' ▼' : ''}`,
                  color: isCrit ? '#fbbf24' : effectiveness > 1 ? '#4ade80' : effectiveness < 1 ? '#94a3b8' : '#f8fafc',
                  life: 0.65,
                });
              };

              const executeMoveImpact = (hitEnemy: ActiveEnemy) => {
                const aoeR = activeMove?.aoeRadius || 0;
                if (aoeR > 0) {
                  if (delivery === 'projectile') {
                    aoeFlashesRef.current.push({
                      x: hitEnemy.x,
                      y: hitEnemy.y,
                      radius: aoeR,
                      color: TYPE_META[attackType].bgHex,
                      life: 0.22,
                      maxLife: 0.22,
                    });
                  }
                  const splashTargets = enemiesRef.current.filter(
                    (e) => Math.hypot(e.x - hitEnemy.x, e.y - hitEnemy.y) <= aoeR
                  );
                  if (splashTargets.length === 0) {
                    for (let h = 0; h < hits; h++) {
                      applyHit(hitEnemy, 1.0, h === 0);
                    }
                  } else {
                    splashTargets.forEach((t, idx) => {
                      for (let h = 0; h < hits; h++) {
                        applyHit(t, idx === 0 ? 1.0 : 0.78, idx === 0 && h === 0);
                      }
                    });
                  }
                } else {
                  for (let h = 0; h < hits; h++) {
                    applyHit(hitEnemy, 1.0, h === 0);
                  }
                }

                // Chain hit passive
                if (form.passive.effectType === 'chain_hit') {
                  const others = enemiesRef.current
                    .filter(
                      (e) =>
                        e.id !== hitEnemy.id &&
                        Math.hypot(e.x - hitEnemy.x, e.y - hitEnemy.y) <= 2.2
                    )
                    .slice(0, form.passive.value);
                  for (const o of others) {
                    attackImpactsRef.current.push({
                      kind: 'chain',
                      x: hitEnemy.x,
                      y: hitEnemy.y,
                      x2: o.x,
                      y2: o.y,
                      angle: 0,
                      attackType: 'electric',
                      life: 0.2,
                      maxLife: 0.2,
                      seed: Math.random() * 1000,
                    });
                    applyHit(o, 0.7, false);
                  }
                }
              };

              const launchAngle = Math.atan2(chosen.y - ty, chosen.x - tx);
              tw.attackAnimTimer = delivery === 'dash' || delivery === 'melee' ? 0.17 : 0.14;
              tw.attackAngle = launchAngle;

              if (delivery === 'projectile') {
                attackImpactsRef.current.push({
                  kind: 'muzzle',
                  x: tx + Math.cos(launchAngle) * 0.25,
                  y: ty + Math.sin(launchAngle) * 0.25,
                  angle: launchAngle,
                  attackType,
                  life: 0.14,
                  maxLife: 0.14,
                  seed: Math.random() * 1000,
                });

                projectilesRef.current.push({
                  id: Math.random().toString(),
                  x: tx,
                  y: ty,
                  targetId: chosen.id,
                  color: TYPE_META[attackType].color,
                  attackType,
                  category: moveCategory,
                  angle: launchAngle,
                  age: 0,
                  trail: [],
                  speed: 13,
                  onHit: executeMoveImpact,
                });
              } else if (delivery === 'melee') {
                attackImpactsRef.current.push({
                  kind: 'slash',
                  x: chosen.x,
                  y: chosen.y,
                  angle: launchAngle,
                  attackType,
                  isCrit: (activeMove?.critBonus || 0) >= 0.15,
                  life: 0.24,
                  maxLife: 0.24,
                  seed: Math.random() * 1000,
                });
                executeMoveImpact(chosen);
              } else if (delivery === 'dash') {
                attackImpactsRef.current.push({
                  kind: 'dash',
                  x: tx,
                  y: ty,
                  x2: chosen.x,
                  y2: chosen.y,
                  angle: launchAngle,
                  attackType,
                  isCrit: (activeMove?.critBonus || 0) >= 0.15,
                  life: 0.24,
                  maxLife: 0.24,
                  seed: Math.random() * 1000,
                });
                executeMoveImpact(chosen);
              } else if (delivery === 'beam') {
                attackImpactsRef.current.push({
                  kind: 'beam',
                  x: tx,
                  y: ty,
                  x2: chosen.x,
                  y2: chosen.y,
                  angle: launchAngle,
                  attackType,
                  life: 0.28,
                  maxLife: 0.28,
                  seed: Math.random() * 1000,
                });
                executeMoveImpact(chosen);
              } else if (delivery === 'bolt') {
                attackImpactsRef.current.push({
                  kind: 'sky_bolt',
                  x: chosen.x,
                  y: chosen.y,
                  angle: Math.PI / 2,
                  attackType,
                  life: 0.26,
                  maxLife: 0.26,
                  seed: Math.random() * 1000,
                });
                executeMoveImpact(chosen);
              } else if (delivery === 'sky') {
                attackImpactsRef.current.push({
                  kind: 'sky_drop',
                  x: chosen.x,
                  y: chosen.y,
                  radius: Math.max(0.85, activeMove?.aoeRadius || 0.9),
                  angle: launchAngle,
                  attackType,
                  life: 0.34,
                  maxLife: 0.34,
                  seed: Math.random() * 1000,
                });
                executeMoveImpact(chosen);
              } else if (delivery === 'nova') {
                attackImpactsRef.current.push({
                  kind: 'nova',
                  x: chosen.x,
                  y: chosen.y,
                  radius: Math.max(0.95, activeMove?.aoeRadius || 1.1),
                  angle: launchAngle,
                  attackType,
                  life: 0.32,
                  maxLife: 0.32,
                  seed: Math.random() * 1000,
                });
                executeMoveImpact(chosen);
              }
            }
          }
        }

        // 5. Update Projectiles
        const nextProjectiles: Projectile[] = [];
        for (const proj of projectilesRef.current) {
          const target = enemiesRef.current.find((e) => e.id === proj.targetId);
          if (!target) continue;
          const dx = target.x - proj.x;
          const dy = target.y - proj.y;
          const dist = Math.hypot(dx, dy);
          const stepDist = proj.speed * dt;
          if (dist <= stepDist) {
            proj.onHit(target);
          } else {
            proj.trail.push({ x: proj.x, y: proj.y });
            if (proj.trail.length > 7) proj.trail.shift();
            proj.angle = Math.atan2(dy, dx);
            proj.age += dt;
            proj.x += (dx / dist) * stepDist;
            proj.y += (dy / dist) * stepDist;
            nextProjectiles.push(proj);
          }
        }
        projectilesRef.current = nextProjectiles;

        // 6. Update Floating Texts, AoE Flashes & Cinematic Skills
        floatingTextsRef.current = floatingTextsRef.current
          .map((ft) => ({ ...ft, y: ft.y - dt * 0.8, life: ft.life - dt }))
          .filter((ft) => ft.life > 0);
        aoeFlashesRef.current = aoeFlashesRef.current
          .map((f) => ({ ...f, life: f.life - dt }))
          .filter((f) => f.life > 0);
        attackImpactsRef.current = attackImpactsRef.current
          .map((fx) => ({ ...fx, life: fx.life - dt }))
          .filter((fx) => fx.life > 0)
          .slice(-90);
        skillCinematicsRef.current = skillCinematicsRef.current
          .map((fx) => ({ ...fx, life: fx.life - dt }))
          .filter((fx) => fx.life > 0);
        skillParticlesRef.current = skillParticlesRef.current
          .map((pt) => {
            const damp = pt.drag ? Math.max(0.2, 1 - pt.drag * dt) : 1;
            const vx = pt.vx * damp;
            const vy = pt.vy * damp + pt.gravity * dt;
            return {
              ...pt,
              x: pt.x + vx * dt,
              y: pt.y + vy * dt,
              vx,
              vy,
              life: pt.life - dt,
            };
          })
          .filter((pt) => pt.life > 0)
          .slice(-340);
        if (shakeRef.current.time > 0) {
          shakeRef.current.time = Math.max(0, shakeRef.current.time - dt);
          if (shakeRef.current.time === 0) shakeRef.current.intensity = 0;
        }

        // 7. Check Wave Completion
        if (
          st.waveActive &&
          spawnQueueRef.current.length === 0 &&
          enemiesRef.current.length === 0 &&
          st.gameOver === 'none'
        ) {
          st.waveActive = false;
          setWaveActive(false);

          // Wave clear bonus cash + Gold
          const waveBonusCash = 55 + st.wave * 10;
          st.cash += waveBonusCash;
          setCash(st.cash);

          if (mode !== 'trial') {
            const waveGold = 18 + Math.floor(st.wave * 2);
            st.earnedGold += waveGold;
            onGrantRewards({
              gold: waveGold,
              diamonds: 0,
              endlessWave: mode === 'endless' ? st.wave : undefined,
            });
          }

          // Check Normal Victory (Wave 25) or Trial Victory (Wave 10)
          if (mode === 'normal' && st.wave >= 25) {
            st.gameOver = 'victory';
            setGameOver('victory');
            soundFX.victory();
            const isFirstClear = isFirstMapClearRef.current;
            const bonusGold = isFirstClear ? map.rewardGold : map.repeatRewardGold;
            const bonusDiamonds = isFirstClear ? map.rewardDiamonds : map.repeatRewardDiamonds;
            st.earnedGold += bonusGold;
            st.earnedDiamonds += bonusDiamonds;
            onGrantRewards({
              gold: bonusGold,
              diamonds: bonusDiamonds,
              clearedMapId: map.id,
            });
            setEarnedSummary({
              gold: st.earnedGold,
              diamonds: st.earnedDiamonds,
              megaRing: false,
              stone: '',
              clearType: isFirstClear ? 'first' : 'repeat',
            });
          } else if (mode === 'trial' && st.wave >= 10 && trial) {
            st.gameOver = 'victory';
            setGameOver('victory');
            soundFX.victory();
            onGrantRewards({
              gold: 0,
              diamonds: 0,
              clearedTrialId: trial.id,
              megaStoneId: trial.megaStoneId,
            });
            setEarnedSummary({
              gold: 0,
              diamonds: 0,
              megaRing: false,
              stone: getItemById(trial.megaStoneId)?.name || '',
            });
          } else if (st.autoSkipWave) {
            st.autoSkipCountdown = 1.1;
          }
        }

        // Auto Skip countdown
        if (!st.waveActive && st.autoSkipWave && st.autoSkipCountdown > 0 && st.gameOver === 'none') {
          st.autoSkipCountdown -= dt;
          if (st.autoSkipCountdown <= 0) {
            startNextWave();
          }
        }
      }

      // Update Boss HUD snapshot at ~7Hz
      if (now - bossHudTickRef.current >= 140) {
        bossHudTickRef.current = now;
        const activeBosses = enemiesRef.current.filter((e) => e.isBoss);
        if (activeBosses.length === 0) {
          setActiveBossHud((prev) => (prev ? null : prev));
        } else {
          const focusBoss =
            activeBosses.find((b) => !b.isMiniboss) || activeBosses[0];
          const skills = focusBoss.bossSkills || [];
          const nextSkill =
            focusBoss.pendingBossSkill ||
            skills[(focusBoss.bossSkillIndex ?? 0) % Math.max(1, skills.length)];
          setActiveBossHud({
            name: focusBoss.name,
            spriteId: focusBoss.spriteId,
            hp: Math.max(0, Math.round(focusBoss.hp)),
            maxHp: focusBoss.maxHp,
            shieldHp: Math.max(0, Math.round(focusBoss.shieldHp || 0)),
            maxShieldHp: focusBoss.maxShieldHp || 0,
            nextSkillName: nextSkill?.name || 'Boss Strike',
            cooldown: Math.max(0, focusBoss.bossSkillCooldown ?? 0),
            maxCooldown: nextSkill?.cooldown || 8.5,
            isCasting: !!(focusBoss.skillWindupTimer && focusBoss.skillWindupTimer > 0),
            phase2: !!focusBoss.phase2Triggered,
            isMiniboss: focusBoss.isMiniboss,
          });
        }
      }

      // ================= RENDER CANVAS =================
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        ctx.imageSmoothingEnabled = false;
        ctx.save();
        if (shakeRef.current.time > 0) {
          const sx = (Math.random() - 0.5) * 2 * shakeRef.current.intensity;
          const sy = (Math.random() - 0.5) * 2 * shakeRef.current.intensity;
          ctx.translate(Math.round(sx), Math.round(sy));
        }

        // Cached pixel biome tilemap + auto-tiled road
        if (mapCacheRef.current) {
          ctx.drawImage(mapCacheRef.current, 0, 0);
        }

        // Animated water / lava / rune shimmer + Spawn/Goal beacon pulses
        renderMapAmbientEffects(ctx, map, now);

        // Placement / hover tile tactical preview
        const hov = hoverTileRef.current;
        if (hov && st.gameOver === 'none') {
          const existingAtHover = towersRef.current.find(
            (t) => t.gx === hov.gx && t.gy === hov.gy
          );
          const isPathHover = pathCells.has(`${hov.gx},${hov.gy}`);
          const teamPoke = selectedTeamUidRef.current
            ? save.ownedPokemon.find((p) => p.uid === selectedTeamUidRef.current)
            : undefined;
          const teamSpecies = teamPoke ? getSpeciesById(teamPoke.speciesId) : undefined;

          if (existingAtHover) {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
            ctx.lineWidth = 2;
            ctx.strokeRect(hov.gx * TILE + 2, hov.gy * TILE + 2, TILE - 4, TILE - 4);
          } else if (isPathHover && teamSpecies) {
            ctx.fillStyle = 'rgba(239, 68, 68, 0.2)';
            ctx.fillRect(hov.gx * TILE, hov.gy * TILE, TILE, TILE);
            ctx.strokeStyle = 'rgba(248, 113, 113, 0.8)';
            ctx.lineWidth = 2;
            ctx.strokeRect(hov.gx * TILE + 2, hov.gy * TILE + 2, TILE - 4, TILE - 4);
          } else if (teamSpecies && teamPoke) {
            const pokeCount = towersRef.current.filter(
              (t) => t.ownedUid === teamPoke.uid
            ).length;
            const pokeCapReached =
              pokeCount >= MAX_DEPLOYED_BY_RARITY[teamSpecies.rarity];

            if (pokeCapReached) {
              ctx.fillStyle = 'rgba(239, 68, 68, 0.2)';
              ctx.fillRect(hov.gx * TILE, hov.gy * TILE, TILE, TILE);
              ctx.strokeStyle = 'rgba(248, 113, 113, 0.8)';
              ctx.lineWidth = 2;
              ctx.strokeRect(hov.gx * TILE + 2, hov.gy * TILE + 2, TILE - 4, TILE - 4);
            } else {
              const affordable = st.cash >= teamSpecies.deployCost;
              ctx.fillStyle = affordable
                ? 'rgba(52, 211, 153, 0.22)'
                : 'rgba(251, 191, 36, 0.2)';
              ctx.fillRect(hov.gx * TILE, hov.gy * TILE, TILE, TILE);
              ctx.strokeStyle = affordable ? '#34d399' : '#fbbf24';
              ctx.lineWidth = 2;
              ctx.strokeRect(hov.gx * TILE + 2, hov.gy * TILE + 2, TILE - 4, TILE - 4);

              // Range preview circle
              const hoverItem = getItemById(teamPoke?.equippedItemId);
              const hoverRange =
                teamSpecies.stats.range * (1 + (hoverItem?.statMultipliers?.range ?? 0)) +
                (hoverItem?.statBoosts?.range ?? 0) +
                (hoverItem?.rangeBonus ?? 0);
              ctx.save();
              ctx.beginPath();
              ctx.setLineDash([5, 5]);
              ctx.arc(
                (hov.gx + 0.5) * TILE,
                (hov.gy + 0.5) * TILE,
                hoverRange * TILE,
                0,
                Math.PI * 2
              );
              ctx.strokeStyle = affordable
                ? 'rgba(52, 211, 153, 0.65)'
                : 'rgba(251, 191, 36, 0.55)';
              ctx.lineWidth = 1.5;
              ctx.stroke();
              ctx.restore();
            }
          }
        }

        // Selected Tower Range Circle
        if (selectedTowerId) {
          const sel = towersRef.current.find((t) => t.id === selectedTowerId);
          if (sel) {
            const owned = save.ownedPokemon.find((p) => p.uid === sel.ownedUid);
            const selForm = owned
              ? computeTowerForm(
                  owned,
                  sel.level,
                  sel.isMega,
                  weatherRef.current,
                  sel.nature,
                  save.hasMegaRing || st.unlockedMegaRingInRun
                )
              : undefined;
            if (selForm) {
              const r = selForm.stats.range * TILE;
              ctx.beginPath();
              ctx.arc((sel.gx + 0.5) * TILE, (sel.gy + 0.5) * TILE, r, 0, Math.PI * 2);
              ctx.fillStyle = 'rgba(250, 204, 21, 0.12)';
              ctx.fill();
              ctx.strokeStyle = 'rgba(250, 204, 21, 0.7)';
              ctx.lineWidth = 2;
              ctx.stroke();
            }
          }
        }

        // AoE Shockwave Flashes
        for (const f of aoeFlashesRef.current) {
          const p = 1 - f.life / f.maxLife;
          const alpha = f.life / f.maxLife;
          const r = f.radius * TILE * (0.45 + p * 0.65);
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.beginPath();
          ctx.arc(f.x * TILE, f.y * TILE, r, 0, Math.PI * 2);
          ctx.fillStyle = f.color;
          ctx.globalAlpha = alpha * 0.25;
          ctx.fill();
          ctx.globalAlpha = alpha * 0.9;
          ctx.strokeStyle = f.color;
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(f.x * TILE, f.y * TILE, r * 0.6, 0, Math.PI * 2);
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.5;
          ctx.globalAlpha = alpha * 0.65;
          ctx.stroke();
          ctx.restore();
        }

        // Placed Towers
        for (const tw of towersRef.current) {
          const owned = save.ownedPokemon.find((p) => p.uid === tw.ownedUid);
          if (!owned) continue;
          const form = computeTowerForm(
            owned,
            tw.level,
            tw.isMega,
            weatherRef.current,
            tw.nature,
            save.hasMegaRing || st.unlockedMegaRingInRun
          );

          const px = tw.gx * TILE;
          const py = tw.gy * TILE;

          // Base pedestal
          ctx.fillStyle = tw.isMega ? 'rgba(16, 185, 129, 0.32)' : 'rgba(15, 23, 42, 0.55)';
          ctx.fillRect(px + 4, py + 4, TILE - 8, TILE - 8);
          if (selectedTowerId === tw.id || tw.isMega) {
            ctx.strokeStyle = tw.isMega ? '#34d399' : '#facc15';
            ctx.lineWidth = 2;
            ctx.strokeRect(px + 4, py + 4, TILE - 8, TILE - 8);
          }

          // Active skill cast aura burst around caster
          if (tw.skillCastTimer && tw.skillCastTimer > 0) {
            const castRatio = tw.skillCastTimer / (tw.isMega ? 0.58 : 0.44);
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = Math.min(0.95, castRatio);
            ctx.strokeStyle = tw.skillCastColor || '#38bdf8';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(
              px + TILE / 2,
              py + TILE / 2,
              TILE * (0.45 + (1 - castRatio) * 0.38),
              0,
              Math.PI * 2
            );
            ctx.stroke();
            ctx.restore();
          }

          const img = getSpriteImg(form.spriteId);
          const animRatio =
            tw.attackAnimTimer && tw.attackAnimTimer > 0
              ? Math.min(1, tw.attackAnimTimer / 0.16)
              : 0;
          const lunge =
            animRatio > 0 && tw.attackAngle !== undefined
              ? Math.sin(animRatio * Math.PI) * 6
              : 0;
          const lungeX = lunge > 0 && tw.attackAngle !== undefined ? Math.cos(tw.attackAngle) * lunge : 0;
          const lungeY = lunge > 0 && tw.attackAngle !== undefined ? Math.sin(tw.attackAngle) * lunge : 0;
          if (img) {
            ctx.drawImage(img, px - 2 + lungeX, py - 4 + lungeY, TILE + 4, TILE + 4);
          } else {
            ctx.fillStyle = TYPE_META[form.types[0]].bgHex;
            ctx.fillRect(px + 12 + lungeX, py + 12 + lungeY, TILE - 24, TILE - 24);
          }

          // Level badge
          ctx.fillStyle = '#020617';
          ctx.fillRect(px + 2, py + 2, 22, 13);
          ctx.fillStyle = tw.level >= 16 ? '#34d399' : tw.level >= 7 ? '#fbbf24' : '#f8fafc';
          ctx.font = 'bold 10px monospace';
          ctx.fillText(`L${tw.level}`, px + 4, py + 12);

          // Skill ready dot (Legendaries & Mega Evolutions)
          if (form.megaActive && tw.megaSkillCooldown <= 0) {
            ctx.fillStyle = '#34d399';
            ctx.fillRect(px + TILE - 10, py + 4, 6, 6);
          } else if (form.active && tw.skillCooldown <= 0) {
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(px + TILE - 10, py + 4, 6, 6);
          }

          // Tower Stunned / Weakened overlay from Boss Skills
          if (tw.stunTimer && tw.stunTimer > 0) {
            ctx.save();
            ctx.fillStyle = 'rgba(250, 204, 21, 0.24)';
            ctx.fillRect(px + 4, py + 4, TILE - 8, TILE - 8);
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 2;
            ctx.strokeRect(px + 4, py + 4, TILE - 8, TILE - 8);
            const s1 = px + TILE / 2 + Math.cos(now * 0.015) * 10;
            const s2 = px + TILE / 2 - Math.cos(now * 0.015) * 10;
            ctx.fillStyle = '#fef08a';
            ctx.fillRect(s1 - 2, py + 7, 4, 4);
            ctx.fillRect(s2 - 2, py + 7, 4, 4);
            ctx.fillStyle = '#020617';
            ctx.fillRect(px + 6, py + TILE - 13, TILE - 12, 10);
            ctx.fillStyle = '#fde047';
            ctx.font = 'bold 8px monospace';
            ctx.fillText('STUN', px + 13, py + TILE - 5);
            ctx.restore();
          } else if (tw.atkDebuffTimer && tw.atkDebuffTimer > 0) {
            ctx.fillStyle = '#020617';
            ctx.fillRect(px + TILE - 16, py + TILE - 13, 14, 11);
            ctx.fillStyle = '#fb923c';
            ctx.font = 'bold 9px monospace';
            ctx.fillText('▼', px + TILE - 12, py + TILE - 4);
          }
        }

        // Enemies
        for (const en of enemiesRef.current) {
          const cx = en.x * TILE;
          const cy = en.y * TILE;
          const drawSize = en.isEternamax ? 72 : en.isBoss ? 56 : 42;

          // Eternamax Galactic Dynamax Aura
          if (en.isEternamax) {
            ctx.save();
            const auraPulse = 0.5 + 0.5 * Math.sin(now * 0.008);
            ctx.strokeStyle = `rgba(244, 63, 94, ${0.45 + auraPulse * 0.45})`;
            ctx.fillStyle = `rgba(147, 51, 234, ${0.12 + auraPulse * 0.1})`;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(cx, cy, drawSize * 0.58 + auraPulse * 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }

          // Boss Skill Windup Telegraph Ring
          if (en.isBoss && en.skillWindupTimer && en.skillWindupTimer > 0 && en.pendingBossSkill) {
            const p = 1 - en.skillWindupTimer / 0.85;
            const skColor = TYPE_META[en.pendingBossSkill.type]?.bgHex || '#f43f5e';
            ctx.save();
            ctx.strokeStyle = skColor;
            ctx.globalAlpha = 0.35 + 0.5 * Math.sin(now * 0.03);
            ctx.lineWidth = 2.5;
            ctx.setLineDash([6, 4]);
            ctx.beginPath();
            ctx.arc(cx, cy, en.pendingBossSkill.radius * TILE * (0.35 + p * 0.65), 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.globalAlpha = 0.9;
            ctx.beginPath();
            ctx.arc(cx, cy, drawSize * 0.58, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          // Boss Shield Barrier Ring
          if (en.shieldHp && en.shieldHp > 0) {
            ctx.save();
            ctx.strokeStyle = '#38bdf8';
            ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(cx, cy, drawSize * 0.52, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }

          // Haste Surge Streaks
          if (en.hasteTimer && en.hasteTimer > 0) {
            ctx.save();
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = 2;
            const pulse = (now * 0.015) % 8;
            ctx.strokeRect(cx - drawSize * 0.45 - pulse, cy - 10, 6, 2);
            ctx.strokeRect(cx - drawSize * 0.48 - pulse, cy + 6, 8, 2);
            ctx.restore();
          }

          // Slow aura ring beneath slowed enemy
          if (en.slowTimer > 0 && !(en.hasteTimer && en.hasteTimer > 0)) {
            ctx.save();
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(cx, cy + drawSize * 0.28, drawSize * 0.36, drawSize * 0.14, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          const img = getSpriteImg(en.spriteId);
          if (img) {
            ctx.drawImage(img, cx - drawSize / 2, cy - drawSize / 2, drawSize, drawSize);
          } else {
            ctx.fillStyle = en.isBoss ? '#dc2626' : '#f43f5e';
            ctx.fillRect(cx - 12, cy - 12, 24, 24);
          }

          // Hit flash pulse
          if (en.hitFlashTimer > 0) {
            ctx.save();
            ctx.globalAlpha = Math.min(0.65, en.hitFlashTimer * 6);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(cx - drawSize * 0.28, cy - drawSize * 0.28, drawSize * 0.56, drawSize * 0.56);
            ctx.restore();
          }

          // Burn / Poison rising pixel sparks
          if (en.burnTimer > 0) {
            const flicker = Math.sin(now * 0.02 + cx) * 4;
            ctx.fillStyle = '#f97316';
            ctx.fillRect(cx - 8 + flicker, cy - 4, 4, 4);
            ctx.fillStyle = '#fde047';
            ctx.fillRect(cx + 5 - flicker, cy + 2, 3, 3);
          }
          if (en.poisonTimer > 0) {
            const bob = Math.cos(now * 0.015 + cy) * 4;
            ctx.fillStyle = '#c084fc';
            ctx.fillRect(cx - 6, cy - 6 + bob, 4, 4);
            ctx.fillStyle = '#9333ea';
            ctx.fillRect(cx + 5, cy - 2 - bob, 3, 3);
          }

          // HP Bar & Boss Shield Overlay
          const barW = en.isBoss ? 52 : 32;
          const barH = en.isBoss ? 6 : 4;
          const pct = Math.max(0, en.hp / en.maxHp);
          ctx.fillStyle = '#020617';
          ctx.fillRect(cx - barW / 2 - 1, cy - drawSize / 2 - 5, barW + 2, barH + 2);
          ctx.fillStyle = en.isBoss ? (en.phase2Triggered ? '#ef4444' : '#f59e0b') : '#22c55e';
          ctx.fillRect(cx - barW / 2, cy - drawSize / 2 - 4, barW * pct, barH);
          if (en.shieldHp && en.shieldHp > 0 && en.maxShieldHp) {
            const shPct = Math.min(1, en.shieldHp / en.maxShieldHp);
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(cx - barW / 2, cy - drawSize / 2 - 4, barW * shPct, 2);
          }
          if (en.armorBuffTimer && en.armorBuffTimer > 0) {
            ctx.strokeStyle = '#cbd5e1';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(cx - barW / 2 - 1, cy - drawSize / 2 - 5, barW + 2, barH + 2);
          }

          // Boss casting warning icon
          if (en.skillWindupTimer && en.skillWindupTimer > 0) {
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(cx - 5, cy - drawSize / 2 - 17, 10, 10);
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 9px monospace';
            ctx.fillText('!', cx - 2, cy - drawSize / 2 - 9);
          } else if (en.stunTimer > 0) {
            const sx1 = cx + Math.cos(now * 0.012) * 9;
            const sx2 = cx - Math.cos(now * 0.012) * 9;
            ctx.fillStyle = '#fde047';
            ctx.fillRect(sx1 - 2, cy - drawSize / 2 - 12, 4, 4);
            ctx.fillRect(sx2 - 2, cy - drawSize / 2 - 12, 4, 4);
          } else if (en.armorBreakTimer > 0) {
            ctx.fillStyle = '#fb7185';
            ctx.fillRect(cx - 4, cy - drawSize / 2 - 11, 8, 4);
          } else if (en.burnTimer > 0) {
            ctx.fillStyle = '#f97316';
            ctx.fillRect(cx - 4, cy - drawSize / 2 - 11, 8, 4);
          } else if (en.poisonTimer > 0) {
            ctx.fillStyle = '#a855f7';
            ctx.fillRect(cx - 4, cy - drawSize / 2 - 11, 8, 4);
          }
        }

        // Projectiles (Typed pixel bolts & trails)
        for (const p of projectilesRef.current) {
          renderAttackProjectile(ctx, p, TILE);
        }

        // Basic Attack Muzzle, Slash, Spark & Chain Arcs
        renderAttackImpacts(ctx, attackImpactsRef.current, TILE);

        // Cinematic Active Skill VFX & Particles
        renderSkillCinematics(
          ctx,
          skillCinematicsRef.current,
          skillParticlesRef.current,
          TILE,
          COLS * TILE,
          ROWS * TILE
        );

        // Floating combat text
        ctx.font = 'bold 11px monospace';
        for (const ft of floatingTextsRef.current) {
          ctx.fillStyle = '#020617';
          ctx.fillText(ft.text, ft.x * TILE - 13, ft.y * TILE + 1);
          ctx.fillStyle = ft.color;
          ctx.fillText(ft.text, ft.x * TILE - 14, ft.y * TILE);
        }

        // Weather overlay particles
        const activeWeather = weatherRef.current;
        if (activeWeather !== 'clear') {
          ctx.save();
          if (activeWeather === 'sun') {
            ctx.fillStyle = 'rgba(251, 146, 60, 0.08)';
            ctx.fillRect(0, 0, COLS * TILE, ROWS * TILE);
            ctx.fillStyle = 'rgba(253, 224, 71, 0.55)';
          } else if (activeWeather === 'rain') {
            ctx.fillStyle = 'rgba(59, 130, 246, 0.08)';
            ctx.fillRect(0, 0, COLS * TILE, ROWS * TILE);
            ctx.fillStyle = 'rgba(147, 197, 253, 0.7)';
          } else if (activeWeather === 'sandstorm') {
            ctx.fillStyle = 'rgba(217, 119, 6, 0.12)';
            ctx.fillRect(0, 0, COLS * TILE, ROWS * TILE);
            ctx.fillStyle = 'rgba(253, 186, 116, 0.7)';
          } else if (activeWeather === 'hail') {
            ctx.fillStyle = 'rgba(103, 232, 249, 0.08)';
            ctx.fillRect(0, 0, COLS * TILE, ROWS * TILE);
            ctx.fillStyle = 'rgba(224, 242, 254, 0.85)';
          } else if (activeWeather === 'wind') {
            ctx.fillStyle = 'rgba(16, 185, 129, 0.08)';
            ctx.fillRect(0, 0, COLS * TILE, ROWS * TILE);
            ctx.fillStyle = 'rgba(110, 231, 183, 0.65)';
          }

          for (const wp of weatherParticlesRef.current) {
            if (activeWeather === 'rain') {
              ctx.fillRect(wp.x, wp.y, 2, wp.size);
            } else if (activeWeather === 'wind') {
              ctx.fillRect(wp.x, wp.y, wp.size, 2);
            } else {
              ctx.fillRect(wp.x, wp.y, wp.size, wp.size);
            }
          }
          ctx.restore();
        }

        ctx.restore();
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [map, mode, trial, pathCells, selectedTowerId, save.ownedPokemon, save.hasMegaRing]);

  // Periodically sync tower cooldowns/damage to inspector & bottom-left active skill bar
  useEffect(() => {
    const id = setInterval(() => {
      if (
        selectedTowerId ||
        (towersRef.current.length > 0 &&
          !simStateRef.current.paused &&
          simStateRef.current.gameOver === 'none')
      ) {
        setTowersSnapshot([...towersRef.current]);
      }
    }, 180);
    return () => clearInterval(id);
  }, [selectedTowerId]);

  useEffect(() => {
    return () => {
      if (cutInTimerRef.current) window.clearTimeout(cutInTimerRef.current);
      if (bossCutInTimerRef.current) window.clearTimeout(bossCutInTimerRef.current);
    };
  }, []);

  const selectedTower = towersSnapshot.find((t) => t.id === selectedTowerId);
  const selectedTowerOwned = selectedTower
    ? save.ownedPokemon.find((p) => p.uid === selectedTower.ownedUid)
    : undefined;
  const selectedTowerSpecies = selectedTowerOwned
    ? getSpeciesById(selectedTowerOwned.speciesId)
    : undefined;
  const selectedTowerForm =
    selectedTower && selectedTowerOwned
      ? computeTowerForm(
          selectedTowerOwned,
          selectedTower.level,
          selectedTower.isMega,
          weather,
          selectedTower.nature,
          save.hasMegaRing || simStateRef.current.unlockedMegaRingInRun
        )
      : undefined;

  const weatherMeta = WEATHER_META[weather];

  return (
    <div className="space-y-4">
      {/* Top Battle Control HUD */}
      <div className="pixel-panel bg-slate-900 p-2.5 sm:p-3 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2.5 sm:gap-3">
        <div className="flex flex-wrap items-center justify-between sm:justify-start gap-2.5 sm:gap-4 min-w-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              onClick={onExit}
              className="pixel-btn bg-slate-800 text-slate-200 px-2.5 sm:px-3 py-1.5 min-h-[38px] text-xs font-bold whitespace-nowrap shrink-0"
            >
              Exit Battle
            </button>

            <div className="min-w-0">
              <div className="text-[10px] sm:text-[11px] text-slate-400 truncate">
                {mode === 'normal'
                  ? 'Normal Mode (25 Waves)'
                  : mode === 'endless'
                  ? 'Endless (W100: Eternatus · W200: Eternamax)'
                  : `Trial: ${trial?.name}`}
              </div>
              <div className="font-pixel text-sm sm:text-base font-bold text-white truncate">
                {map.name}
              </div>
            </div>
          </div>

          <div
            title={weatherMeta.shortEffect}
            className="flex items-center gap-1.5 bg-slate-950 border border-slate-700 px-2 sm:px-2.5 py-1.5 text-[11px] sm:text-xs shrink-0"
          >
            {weather === 'sun' && <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-orange-400" />}
            {weather === 'rain' && <CloudRain className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-400" />}
            {weather === 'hail' && <Snowflake className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-300" />}
            {weather === 'sandstorm' && <Flame className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400" />}
            {weather === 'wind' && <Wind className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400" />}
            {weather === 'clear' && <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-300" />}
            <span className="font-semibold text-slate-200">{weatherMeta.vnName}</span>
          </div>
        </div>

        {/* Metrics & Action Controls */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between xl:justify-end gap-2 sm:gap-3">
          {/* Metrics: Wave, Lives, Battle Cash */}
          <div className="grid grid-cols-3 sm:flex items-center gap-1.5 sm:gap-2.5 font-mono-num text-xs sm:text-sm">
            <div className="bg-slate-950 border border-slate-700 px-2 sm:px-3 py-1.5 text-center sm:text-left">
              <span className="text-slate-400">Wave: </span>
              <strong className="text-amber-300">
                {wave}
                {mode === 'normal' ? '/25' : mode === 'trial' ? '/10' : ''}
              </strong>
            </div>
            <div className="bg-slate-950 border border-slate-700 px-2 sm:px-3 py-1.5 text-center sm:text-left">
              <span className="text-slate-400">Lives: </span>
              <strong className="text-rose-400">{lives}</strong>
            </div>
            <div className="bg-slate-950 border border-slate-700 px-2 sm:px-3 py-1.5 text-center sm:text-left">
              <span className="text-slate-400">Cash: </span>
              <strong className="text-emerald-300">{cash}₽</strong>
            </div>
          </div>

          {/* Action Controls: Start, x2/x3 Speed, AutoSkipWave, AutoSkill, Pause */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <button
              onClick={startNextWave}
              disabled={waveActive || gameOver !== 'none'}
              className="pixel-btn bg-emerald-500 text-slate-950 px-3 sm:px-4 py-1.5 min-h-[38px] text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 flex-1 sm:flex-none"
            >
              <Play className="w-3.5 h-3.5" />
              {wave === 0 ? 'Start' : waveActive ? 'In Wave...' : `Wave ${wave + 1}`}
            </button>

            <button
              onClick={() => setSpeedMult((s) => (s === 1 ? 2 : s === 2 ? 3 : 1))}
              className={`pixel-btn px-2.5 sm:px-3 py-1.5 min-h-[38px] text-xs font-bold flex items-center gap-1 whitespace-nowrap shrink-0 ${
                speedMult > 1 ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-200'
              }`}
            >
              <FastForward className="w-3.5 h-3.5" />
              x{speedMult}
            </button>

            <button
              onClick={() => setAutoSkipWave((v) => !v)}
              className={`pixel-btn px-2.5 sm:px-3 py-1.5 min-h-[38px] text-[11px] sm:text-xs font-bold whitespace-nowrap shrink-0 ${
                autoSkipWave ? 'bg-sky-400 text-slate-950' : 'bg-slate-800 text-slate-300'
              }`}
            >
              AutoWave: {autoSkipWave ? 'ON' : 'OFF'}
            </button>

            <button
              onClick={() => setAutoSkill((v) => !v)}
              className={`pixel-btn px-2.5 sm:px-3 py-1.5 min-h-[38px] text-[11px] sm:text-xs font-bold whitespace-nowrap shrink-0 ${
                autoSkill ? 'bg-purple-400 text-slate-950' : 'bg-slate-800 text-slate-300'
              }`}
            >
              AutoSkill: {autoSkill ? 'ON' : 'OFF'}
            </button>

            <button
              onClick={() => setPaused((p) => !p)}
              className="pixel-btn bg-slate-800 text-slate-200 px-3 py-1.5 min-h-[38px] text-xs font-bold whitespace-nowrap shrink-0 flex items-center justify-center"
              aria-label={paused ? 'Resume battle' : 'Pause battle'}
            >
              {paused ? 'Resume' : <Pause className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Event Banner */}
      {bannerMsg && (
        <div className="bg-amber-400 text-slate-950 font-bold text-xs px-4 py-2 border-2 border-slate-950 text-center">
          {bannerMsg}
        </div>
      )}

      {/* Main Battlefield + Right Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 items-start">
        <div className="lg:col-span-3 space-y-3">
          <div className="pixel-panel bg-slate-950 p-1.5 relative overflow-hidden">
            {/* Active Boss HP & Next Skill HUD Bar — Above canvas on mobile, floating overlay on sm+ */}
            {activeBossHud && gameOver === 'none' && (
              <div className="mb-1.5 sm:mb-0 sm:pointer-events-none sm:absolute sm:top-2.5 sm:left-1/2 sm:-translate-x-1/2 sm:z-20 w-full sm:w-[min(92%,460px)] bg-slate-950/95 border-2 border-rose-500/80 px-2.5 sm:px-3 py-1.5 shadow-xl">
                <div className="flex items-center gap-2 sm:gap-2.5">
                  <div className="bg-slate-900 border border-rose-500/50 p-0.5 shrink-0">
                    <PokemonSprite
                      spriteId={activeBossHud.spriteId}
                      alt={activeBossHud.name}
                      size={30}
                    />
                  </div>
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[11px] leading-none">
                      <span className="font-pixel font-bold text-rose-300 truncate">
                        {activeBossHud.name}
                        {activeBossHud.phase2 ? ' · ENRAGED' : ''}
                      </span>
                      <span className="font-mono-num text-slate-200 font-bold shrink-0">
                        {activeBossHud.hp.toLocaleString()}/{activeBossHud.maxHp.toLocaleString()}
                        {activeBossHud.shieldHp > 0 && (
                          <span className="text-sky-300"> (+{activeBossHud.shieldHp})</span>
                        )}
                      </span>
                    </div>
                    <div className="h-2 bg-slate-900 border border-slate-700 overflow-hidden relative">
                      <div
                        className={`h-full transition-all duration-100 ${
                          activeBossHud.phase2 ? 'bg-rose-500' : 'bg-amber-500'
                        }`}
                        style={{
                          width: `${Math.max(
                            0,
                            Math.min(100, (activeBossHud.hp / Math.max(1, activeBossHud.maxHp)) * 100)
                          )}%`,
                        }}
                      />
                      {activeBossHud.shieldHp > 0 && activeBossHud.maxShieldHp > 0 && (
                        <div
                          className="absolute inset-y-0 left-0 bg-sky-400/80"
                          style={{
                            width: `${Math.min(
                              100,
                              (activeBossHud.shieldHp / activeBossHud.maxShieldHp) * 100
                            )}%`,
                          }}
                        />
                      )}
                    </div>
                    <div className="flex items-center justify-between text-[10px] font-mono-num gap-2">
                      <span className={`truncate ${activeBossHud.isCasting ? 'text-rose-300 font-bold animate-pulse' : 'text-amber-200'}`}>
                        {activeBossHud.isCasting
                          ? `CASTING: ${activeBossHud.nextSkillName}!`
                          : `Next Skill: ${activeBossHud.nextSkillName}`}
                      </span>
                      <span className="text-slate-400 shrink-0">
                        {activeBossHud.isCasting
                          ? 'NOW'
                          : `${activeBossHud.cooldown.toFixed(1)}s`}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="relative">
              <canvas
                ref={canvasRef}
                width={COLS * TILE}
                height={ROWS * TILE}
                onClick={handleCanvasClick}
                onMouseMove={handleCanvasMouseMove}
                onMouseLeave={handleCanvasMouseLeave}
                className="w-full h-auto block cursor-crosshair pixelated"
              />

              {/* Boss Skill Cast Cut-In */}
              {bossSkillCutIn && gameOver === 'none' && (
                <div
                  key={bossSkillCutIn.id}
                  className="animate-skill-cutin pointer-events-none absolute top-2 right-2 sm:top-3 sm:right-3 z-20 border-2 border-rose-400 bg-rose-950/95 px-2 py-1.5 sm:px-3 sm:py-2 flex items-center gap-2 sm:gap-2.5 shadow-xl max-w-[195px] sm:max-w-[300px]"
                >
                  <div
                    className="w-1 self-stretch shrink-0"
                    style={{ backgroundColor: TYPE_META[bossSkillCutIn.type].bgHex }}
                  />
                  <div className="bg-slate-950/90 border border-rose-400 p-0.5 shrink-0 hidden sm:block">
                    <PokemonSprite
                      spriteId={bossSkillCutIn.spriteId}
                      alt={bossSkillCutIn.bossName}
                      size={36}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[9px] sm:text-[10px] font-mono-num font-bold uppercase tracking-wider text-rose-300 truncate">
                      BOSS · {bossSkillCutIn.bossName}
                    </div>
                    <div className="font-pixel text-xs sm:text-sm font-bold text-white leading-tight truncate">
                      {bossSkillCutIn.skillName}!
                    </div>
                    <div className="text-[10px] text-rose-100/85 leading-snug line-clamp-2 hidden sm:block">
                      {bossSkillCutIn.description}
                    </div>
                  </div>
                </div>
              )}

              {/* Non-Blocking Cinematic Active Skill Cut-In */}
              {skillCutIn && gameOver === 'none' && (
                <div
                  key={skillCutIn.id}
                  className={`animate-skill-cutin pointer-events-none absolute bottom-2 right-2 sm:bottom-3 sm:right-3 z-20 border-2 px-2 py-1.5 sm:px-3 sm:py-2 flex items-center gap-2 sm:gap-2.5 shadow-xl overflow-hidden max-w-[195px] sm:max-w-xs ${
                    skillCutIn.isMega
                      ? 'border-emerald-300 bg-slate-950/95'
                      : CUTIN_TYPE_STYLES[skillCutIn.type]
                  }`}
                >
                  <div
                    className="w-1 self-stretch shrink-0"
                    style={{ backgroundColor: TYPE_META[skillCutIn.type].bgHex }}
                  />
                  <div
                    className={`bg-slate-950/90 border p-0.5 shrink-0 hidden sm:block ${
                      skillCutIn.isMega ? 'border-emerald-400' : 'border-slate-700'
                    }`}
                  >
                    <PokemonSprite
                      spriteId={skillCutIn.spriteId}
                      alt={skillCutIn.pokemonName}
                      size={40}
                    />
                  </div>
                  <div className="min-w-0 pr-1">
                    <div className="text-[9px] sm:text-[10px] font-mono-num font-bold uppercase tracking-wider flex items-center gap-1 truncate">
                      <span className={skillCutIn.isMega ? 'text-emerald-300' : 'text-amber-300'}>
                        {skillCutIn.isMega ? 'MEGA' : 'SKILL'}
                      </span>
                      <span className="text-slate-400 truncate">· {skillCutIn.pokemonName}</span>
                    </div>
                    <div className="font-pixel text-xs sm:text-base font-bold text-white leading-tight truncate">
                      {skillCutIn.skillName}!
                    </div>
                  </div>
                </div>
              )}

              {/* End Game Overlay */}
              {gameOver !== 'none' && (
                <div className="absolute inset-0 z-30 bg-slate-950/85 flex items-center justify-center p-2.5 sm:p-4">
                  <div className="pixel-panel bg-slate-900 p-4 sm:p-6 max-w-md w-full max-h-full overflow-y-auto text-center space-y-3 sm:space-y-4">
                    <h3
                      className={`font-pixel text-2xl sm:text-3xl font-bold ${
                        gameOver === 'victory' ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {gameOver === 'victory' ? 'VICTORY!' : 'DEFEAT!'}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-300">
                      {gameOver === 'victory'
                        ? `You conquered every wave in ${map.name}!`
                        : `You survived until Wave ${wave}. Upgrade your gear and try again!`}
                    </p>
                    <div className="bg-slate-950 border border-slate-800 p-2.5 sm:p-3 text-xs space-y-1 font-mono-num">
                      {mode === 'normal' && earnedSummary.clearType && (
                        <div
                          className={`font-bold mb-1 ${
                            earnedSummary.clearType === 'first'
                              ? 'text-emerald-300'
                              : 'text-slate-400'
                          }`}
                        >
                          {earnedSummary.clearType === 'first'
                            ? 'First Clear Reward!'
                            : 'Repeat Clear Reward'}
                        </div>
                      )}
                      {mode !== 'trial' && (
                        <>
                          <div>Gold Earned: <strong className="text-amber-300">+{earnedSummary.gold}</strong></div>
                          <div>Diamonds Earned: <strong className="text-sky-300">+{earnedSummary.diamonds} 💎</strong></div>
                        </>
                      )}
                      {mode === 'trial' && !earnedSummary.stone && (
                        <div className="text-slate-400">No rewards earned in Trial mode.</div>
                      )}
                      {earnedSummary.stone && (
                        <div className="text-emerald-300 font-bold">
                          Mega Stone Unlocked: {earnedSummary.stone}
                        </div>
                      )}
                      {earnedSummary.megaRing && (
                        <div className="text-purple-300 font-bold">
                          Mega Ring Unlocked!
                        </div>
                      )}
                    </div>
                    <div className="flex justify-center gap-3">
                      <button
                        onClick={onExit}
                        className="pixel-btn bg-amber-400 text-slate-950 px-5 py-2.5 min-h-[42px] text-sm font-bold flex items-center gap-2"
                      >
                        <RotateCcw className="w-4 h-4" />
                        Return to Map
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom-Left Clickable Active Skills Dock — Below canvas on mobile, floating bottom-left on sm+ */}
            {gameOver === 'none' && (() => {
              const hasRing = save.hasMegaRing || simStateRef.current.unlockedMegaRingInRun;
              const skillButtons: Array<{
                key: string;
                towerId: string;
                slot: 'primary' | 'mega';
                pokemonName: string;
                spriteId: number;
                skillName: string;
                skillType: PokemonType;
                cooldown: number;
                maxCooldown: number;
                isStunned: boolean;
                isMegaSlot: boolean;
              }> = [];

              for (const tw of towersSnapshot) {
                const owned = save.ownedPokemon.find((p) => p.uid === tw.ownedUid);
                if (!owned) continue;
                const form = computeTowerForm(
                  owned,
                  tw.level,
                  tw.isMega,
                  weather,
                  tw.nature,
                  hasRing
                );
                const item = getItemById(owned.equippedItemId);
                const hasteMult = 1 - (item?.skillHaste || 0);
                const isStunned = !!(tw.stunTimer && tw.stunTimer > 0);

                if (form.active) {
                  skillButtons.push({
                    key: `${tw.id}-primary`,
                    towerId: tw.id,
                    slot: 'primary',
                    pokemonName: form.displayName,
                    spriteId: form.spriteId,
                    skillName: form.active.name,
                    skillType: form.active.type ?? form.types[0],
                    cooldown: Math.max(0, tw.skillCooldown),
                    maxCooldown: Math.max(0.1, form.active.cooldown * hasteMult),
                    isStunned,
                    isMegaSlot: false,
                  });
                }
                if (form.megaActive) {
                  skillButtons.push({
                    key: `${tw.id}-mega`,
                    towerId: tw.id,
                    slot: 'mega',
                    pokemonName: form.displayName,
                    spriteId: form.spriteId,
                    skillName: form.megaActive.name,
                    skillType: form.megaActive.type ?? form.types[0],
                    cooldown: Math.max(0, tw.megaSkillCooldown),
                    maxCooldown: Math.max(0.1, form.megaActive.cooldown * hasteMult),
                    isStunned,
                    isMegaSlot: true,
                  });
                }
              }

              if (skillButtons.length === 0) return null;

              return (
                <div className="mt-2 sm:mt-0 sm:pointer-events-none sm:absolute sm:bottom-2.5 sm:left-2.5 sm:z-20 sm:max-w-[min(94%,540px)] flex flex-wrap items-end gap-1.5">
                  {skillButtons.map((btn) => {
                    const ready = !btn.isStunned && btn.cooldown <= 0;
                    const cdRatio = Math.min(1, btn.cooldown / btn.maxCooldown);
                    const typeHex = TYPE_META[btn.skillType]?.bgHex || '#38bdf8';

                    return (
                      <button
                        key={btn.key}
                        type="button"
                        onClick={() => castTowerSkill(btn.towerId, true, btn.slot)}
                        disabled={!ready}
                        title={`${btn.pokemonName} — ${btn.skillName}`}
                        className={`sm:pointer-events-auto relative overflow-hidden border-2 px-2 py-1.5 sm:py-1 min-h-[42px] sm:min-h-0 flex items-center gap-1.5 text-left transition-transform shadow-lg ${
                          btn.isStunned
                            ? 'border-amber-400/70 bg-slate-950/90 opacity-70 cursor-not-allowed'
                            : ready
                            ? btn.isMegaSlot
                              ? 'border-emerald-400 bg-slate-950/95 hover:scale-105 active:scale-95 cursor-pointer'
                              : 'border-sky-400 bg-slate-950/95 hover:scale-105 active:scale-95 cursor-pointer'
                            : 'border-slate-700 bg-slate-950/85 opacity-80 cursor-not-allowed'
                        }`}
                      >
                        {!ready && !btn.isStunned && (
                          <div
                            className="absolute inset-y-0 left-0 bg-slate-700/45 pointer-events-none"
                            style={{ width: `${Math.round(cdRatio * 100)}%` }}
                          />
                        )}
                        <div
                          className="w-1 self-stretch shrink-0 relative z-10"
                          style={{ backgroundColor: typeHex }}
                        />
                        <div className="relative z-10 shrink-0">
                          <PokemonSprite
                            spriteId={btn.spriteId}
                            alt={btn.pokemonName}
                            size={26}
                          />
                        </div>
                        <div className="relative z-10 min-w-0 pr-0.5">
                          <div className="flex items-center gap-1 text-[9px] font-mono-num font-bold leading-none">
                            {btn.isMegaSlot && (
                              <span className="text-emerald-300">MEGA</span>
                            )}
                            <span className="text-slate-300 truncate max-w-[76px]">
                              {btn.pokemonName}
                            </span>
                          </div>
                          <div className="text-[11px] font-bold text-white leading-tight truncate max-w-[106px]">
                            {btn.skillName}
                          </div>
                          <div
                            className={`text-[9px] font-mono-num font-bold leading-none mt-0.5 ${
                              btn.isStunned
                                ? 'text-amber-300'
                                : ready
                                ? btn.isMegaSlot
                                  ? 'text-emerald-300'
                                  : 'text-sky-300'
                                : 'text-slate-400'
                            }`}
                          >
                            {btn.isStunned
                              ? 'STUNNED'
                              : ready
                              ? 'READY · CLICK'
                              : `${btn.cooldown.toFixed(1)}s`}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              );
            })()}
          </div>

          {/* Squad Placement Bar */}
          {(() => {
            const deployedByUid: Record<string, number> = {};
            for (const t of towersSnapshot) {
              deployedByUid[t.ownedUid] = (deployedByUid[t.ownedUid] ?? 0) + 1;
            }

            return (
              <div className="pixel-panel bg-slate-900 p-2.5 sm:p-3">
                <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 text-[11px] sm:text-xs text-slate-400 mb-2">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span>
                      Deploy (<strong className="text-slate-200">{towersSnapshot.length}</strong>)
                      {' · '}Max/Pokémon:
                    </span>
                    {(['common', 'rare', 'epic', 'legendary'] as Rarity[]).map((r) => {
                      const max = MAX_DEPLOYED_BY_RARITY[r];
                      const meta = RARITY_LABELS[r];
                      return (
                        <strong key={r} className={`font-mono-num ${meta.colorClass}`}>
                          {meta.name} {max}
                        </strong>
                      );
                    })}
                  </div>
                  <span className="text-slate-300 font-semibold">{weatherMeta.shortEffect}</span>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 sm:gap-2">
                  {teamPokemon.map((poke) => {
                    const sp = getSpeciesById(poke.speciesId);
                    if (!sp) return null;
                    const isSelected = selectedTeamUid === poke.uid;
                    const canAfford = cash >= sp.deployCost;
                    const deployedForPoke = deployedByUid[poke.uid] ?? 0;
                    const maxForPoke = MAX_DEPLOYED_BY_RARITY[sp.rarity];
                    const pokeLimitHit = deployedForPoke >= maxForPoke;
                    const rMeta = RARITY_LABELS[sp.rarity];

                    return (
                      <button
                        key={poke.uid}
                        onClick={() => setSelectedTeamUid(poke.uid)}
                        className={`border-2 p-2 flex flex-col items-center gap-1 transition-colors relative min-h-[44px] ${
                          isSelected
                            ? 'border-amber-400 bg-slate-800'
                            : 'border-slate-700 bg-slate-950 hover:border-slate-500'
                        } ${!canAfford || pokeLimitHit ? 'opacity-60' : ''}`}
                      >
                        <span
                          className={`absolute top-1 left-1 text-[9px] font-mono-num font-bold ${rMeta.colorClass}`}
                        >
                          {rMeta.short}
                        </span>
                        <span
                          className={`absolute top-1 right-1 text-[9px] font-mono-num font-bold ${
                            pokeLimitHit ? 'text-rose-400' : 'text-slate-300'
                          }`}
                        >
                          {deployedForPoke}/{maxForPoke}
                        </span>
                        <PokemonSprite spriteId={sp.spriteId} alt={sp.name} size={42} />
                        <div className="text-[11px] font-bold text-white truncate max-w-full">
                          {sp.name}
                        </div>
                        <div className="text-[11px] font-mono-num text-emerald-300 font-bold">
                          {sp.deployCost}₽
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </div>

        {/* Right Sidebar: Unit Inspector & Mid-Battle Evolution / Mega / Skill */}
        <div className="pixel-panel bg-slate-900 p-3 sm:p-4 space-y-3 sm:space-y-4 lg:sticky lg:top-20">
          {!selectedTower || !selectedTowerOwned || !selectedTowerSpecies || !selectedTowerForm ? (
            <div className="text-xs text-slate-400 space-y-3 py-4">
              <div className="font-pixel text-base font-bold text-slate-200">
                Unit Inspector
              </div>
              <p>
                Click any deployed Pokémon on the map to inspect its <strong>Nature</strong>, level up (evolves at <strong>Lv 7</strong> &amp; <strong>Lv 16</strong>), cast <strong>Active Skills</strong>, or trigger <strong>Mega Evolution</strong>.
              </p>
              <div className="bg-slate-950 border border-slate-800 p-3 space-y-1 text-[11px]">
                <div className="font-bold text-amber-300">Type &amp; Weather Tips:</div>
                <div>• ▲ Green: Super Effective (2x DMG)</div>
                <div>• ▼ Gray: Not Very Effective (0.5x DMG)</div>
                <div>• Active Weather: {weatherMeta.vnName}</div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
                <div className="bg-slate-950 border border-slate-700 p-1 shrink-0">
                  <PokemonSprite
                    spriteId={selectedTowerForm.spriteId}
                    alt={selectedTowerForm.displayName}
                    size={56}
                  />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-mono-num text-amber-300 font-bold">
                    Lv.{selectedTower.level}/{MAX_POKEMON_LEVEL}{' '}
                    {selectedTower.level >= MAX_POKEMON_LEVEL ? '· MAX ' : ''}
                    {selectedTowerForm.isMega ? '· MEGA' : ''}
                  </div>
                  <h4 className="font-pixel text-lg font-bold text-white truncate">
                    {selectedTowerForm.displayName}
                  </h4>
                  <div className="flex gap-1 mt-1">
                    {selectedTowerForm.types.map((t) => (
                      <TypeBadge key={t} type={t} compact />
                    ))}
                  </div>
                </div>
              </div>

              {/* Combat 3-Stat Summary with Nature ▲/▼ */}
              <StatChart
                stats={selectedTowerForm.stats}
                nature={selectedTower.nature}
                title="Stats"
                compact
              />

              {/* Active Boss Debuff Status */}
              {((selectedTower.stunTimer && selectedTower.stunTimer > 0) ||
                (selectedTower.atkDebuffTimer && selectedTower.atkDebuffTimer > 0)) && (
                <div className="text-[11px] font-mono-num bg-rose-950/50 border border-rose-600/70 px-2 py-1.5 text-rose-200 flex items-center justify-between">
                  <span>
                    {selectedTower.stunTimer && selectedTower.stunTimer > 0
                      ? 'STUNNED (Cannot Attack)'
                      : 'WEAKENED (Reduced Speed & DMG)'}
                  </span>
                  <strong className="text-amber-300">
                    {(selectedTower.stunTimer && selectedTower.stunTimer > 0
                      ? selectedTower.stunTimer
                      : selectedTower.atkDebuffTimer || 0
                    ).toFixed(1)}
                    s
                  </strong>
                </div>
              )}

              <div className="flex items-center justify-between text-[11px] font-mono-num bg-slate-950 border border-slate-800 px-2 py-1.5 text-slate-400">
                <span>
                  DMG: <strong className="text-white">{selectedTower.totalDamage}</strong> · KOs:{' '}
                  <strong className="text-emerald-300">{selectedTower.kills}</strong>
                </span>
                <span className="text-[10px] text-purple-300 truncate max-w-[130px]" title={selectedTower.nature.description}>
                  {selectedTower.nature.description}
                </span>
              </div>

              {selectedTowerOwned.equippedItemId && (() => {
                const eqItem = getItemById(selectedTowerOwned.equippedItemId);
                if (!eqItem) return null;
                return (
                  <div
                    className="text-[11px] bg-slate-950 border border-amber-500/40 px-2 py-1.5 flex items-center justify-between gap-2"
                    title={eqItem.description}
                  >
                    <span className="text-amber-300 font-bold truncate">
                      Held: {eqItem.name}
                    </span>
                    <span className="text-[10px] text-slate-400 truncate">
                      {eqItem.description}
                    </span>
                  </div>
                );
              })()}

              {/* Evolution Info */}
              {!selectedTowerForm.isMega && (selectedTowerSpecies.evolvesAt7 || selectedTowerSpecies.evolvesAt16) && (
                <div className="text-[11px] text-emerald-300 bg-emerald-950/30 border border-emerald-800/60 p-2">
                  {selectedTower.level < 7 && selectedTowerSpecies.evolvesAt7
                    ? `Next Evolution: Lv 7 → ${selectedTowerSpecies.evolvesAt7.name}`
                    : selectedTower.level < 16 && selectedTowerSpecies.evolvesAt16
                    ? `Next Evolution: Lv 16 → ${selectedTowerSpecies.evolvesAt16.name}`
                    : 'Final evolution reached!'}
                </div>
              )}

              {/* Upgrade Button */}
              <button
                onClick={() => handleUpgradeTower(selectedTower.id)}
                disabled={
                  selectedTower.level >= MAX_POKEMON_LEVEL ||
                  cash < getUpgradeCost(selectedTower.level)
                }
                className="w-full pixel-btn bg-amber-400 text-slate-950 py-2.5 sm:py-2 px-3 min-h-[40px] text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <ArrowUpCircle className="w-4 h-4" />
                {selectedTower.level >= MAX_POKEMON_LEVEL
                  ? `Max Level (Lv.${MAX_POKEMON_LEVEL})`
                  : `Level Up (${getUpgradeCost(selectedTower.level)}₽)`}
              </button>

              {/* Mega Evolution / Primal Reversion Button */}
              {getSpeciesMegaForms(selectedTowerSpecies).length > 0 && !selectedTower.isMega && (() => {
                const matchedMega = getActiveMegaForm(
                  selectedTowerSpecies,
                  selectedTowerOwned.equippedMegaStoneId
                );
                const hasRing = save.hasMegaRing || simStateRef.current.unlockedMegaRingInRun;
                return (
                  <button
                    onClick={() => handleMegaEvolveTower(selectedTower.id)}
                    disabled={!selectedTowerForm.canMegaEvolve || cash < 250}
                    className="w-full pixel-btn bg-emerald-500 text-slate-950 py-2.5 sm:py-2 px-3 min-h-[40px] text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    <Gem className="w-4 h-4" />
                    {selectedTowerForm.canMegaEvolve && matchedMega
                      ? `${matchedMega.name} (250₽)`
                      : !hasRing
                      ? 'Needs Mega Ring (Wave 100)'
                      : !matchedMega
                      ? 'No Mega Stone / Orb Equipped'
                      : 'Requires Lv 16 for Mega'}
                  </button>
                );
              })()}

              {/* Active Skill Button(s) */}
              {selectedTowerForm.active && (
                <button
                  onClick={() => castTowerSkill(selectedTower.id, true, 'primary')}
                  disabled={selectedTower.skillCooldown > 0}
                  className="w-full pixel-btn bg-sky-400 text-slate-950 py-2.5 sm:py-2 px-3 min-h-[40px] text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <Zap className="w-4 h-4" />
                  {selectedTower.skillCooldown > 0
                    ? `Cooldown: ${selectedTower.skillCooldown.toFixed(1)}s`
                    : `Cast: ${selectedTowerForm.active.name}`}
                </button>
              )}
              {selectedTowerForm.megaActive && (
                <button
                  onClick={() => castTowerSkill(selectedTower.id, true, 'mega')}
                  disabled={selectedTower.megaSkillCooldown > 0}
                  className="w-full pixel-btn bg-emerald-400 text-slate-950 py-2.5 sm:py-2 px-3 min-h-[40px] text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <Sparkles className="w-4 h-4" />
                  {selectedTower.megaSkillCooldown > 0
                    ? `Mega CD: ${selectedTower.megaSkillCooldown.toFixed(1)}s`
                    : `Mega Burst: ${selectedTowerForm.megaActive.name}`}
                </button>
              )}

              {/* 4-Move Combo Slots */}
              <div className="space-y-1.5 bg-slate-950 border border-slate-800 p-2">
                <div className="flex items-center justify-between text-[11px] font-bold text-amber-300">
                  <span>Move Combo ({selectedTower.moves.length}/4)</span>
                  {(() => {
                    const nextLearn = selectedTowerSpecies.learnset.find(
                      (l) => l.learnLevel > selectedTower.level
                    );
                    return nextLearn ? (
                      <span className="text-[10px] text-slate-400 font-normal">
                        Lv {nextLearn.learnLevel}: {nextLearn.move.name}
                      </span>
                    ) : null;
                  })()}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {Array.from({ length: 4 }).map((_, idx) => {
                    const mv = selectedTower.moves[idx];
                    const isNext =
                      mv && selectedTower.moveIndex % selectedTower.moves.length === idx;
                    if (!mv) {
                      return (
                        <div
                          key={idx}
                          className="border border-dashed border-slate-800 p-1.5 text-[10px] text-slate-600 flex items-center justify-center"
                        >
                          Slot {idx + 1} Empty
                        </div>
                      );
                    }
                    const cdRem = selectedTower.moveCooldowns?.[mv.id] || 0;
                    const onCd = cdRem > 0.05;
                    const deliveryLabel =
                      mv.delivery === 'beam'
                        ? 'Beam'
                        : mv.delivery === 'dash'
                        ? 'Dash'
                        : mv.delivery === 'melee'
                        ? 'Melee'
                        : mv.delivery === 'bolt'
                        ? 'Bolt'
                        : mv.delivery === 'sky'
                        ? 'Sky'
                        : mv.delivery === 'nova'
                        ? 'Nova'
                        : 'Shot';
                    return (
                      <div
                        key={mv.id}
                        title={mv.description}
                        className={`border p-1.5 text-[10px] space-y-0.5 ${
                          onCd
                            ? 'border-slate-800 bg-slate-900/60 opacity-75'
                            : isNext
                            ? 'border-amber-400 bg-amber-950/25'
                            : 'border-slate-800 bg-slate-900'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-bold text-white truncate">{mv.name}</span>
                          <span className="text-slate-300 font-mono-num shrink-0">
                            {mv.powerMultiplier.toFixed(2)}x
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-1">
                          <TypeBadge type={mv.type} compact />
                          <span
                            className={`text-[9px] font-mono-num uppercase ${
                              onCd ? 'text-amber-300 font-bold' : 'text-emerald-300'
                            }`}
                          >
                            {onCd ? `${cdRem.toFixed(1)}s` : `${mv.cooldown.toFixed(1)}s`}
                          </span>
                        </div>
                        <div className="text-[9px] text-slate-400 uppercase flex items-center justify-between">
                          <span>{deliveryLabel}</span>
                          <span>
                            {mv.category === 'physical' ? 'PHY' : 'SPC'}
                            {mv.aoeRadius > 0 ? ' · AoE' : ''}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Passive & Active descriptions */}
              <div className="text-[11px] space-y-1.5 text-slate-300 bg-slate-950 border border-slate-800 p-2">
                <div>
                  <strong className="text-amber-300">Passive:</strong> {selectedTowerForm.passive.name} —{' '}
                  {selectedTowerForm.passive.description}
                </div>
                {selectedTowerForm.active ? (
                  <div>
                    <strong className="text-sky-300">Active:</strong> {selectedTowerForm.active.name} —{' '}
                    {selectedTowerForm.active.description}
                  </div>
                ) : (
                  <div className="text-slate-400">
                    <strong className="text-slate-300">Active:</strong> Legendary or Mega Evolution Exclusive (Passive + 4-Move Combo)
                  </div>
                )}
                {selectedTowerForm.megaActive && (
                  <div>
                    <strong className="text-emerald-300">Mega Skill:</strong>{' '}
                    {selectedTowerForm.megaActive.name} — {selectedTowerForm.megaActive.description}
                  </div>
                )}
              </div>

              {/* Priority & Recall */}
              <div className="flex items-center justify-between gap-2 pt-1">
                <select
                  value={selectedTower.priority}
                  onChange={(e) => {
                    const tw = towersRef.current.find((t) => t.id === selectedTower.id);
                    if (tw) {
                      tw.priority = e.target.value as TargetPriority;
                      setTowersSnapshot([...towersRef.current]);
                    }
                  }}
                  className="bg-slate-950 border border-slate-700 text-xs text-slate-200 px-2 py-2 min-h-[38px] flex-1"
                >
                  <option value="first">Target: First</option>
                  <option value="strongest">Target: Strongest</option>
                  <option value="closest">Target: Closest</option>
                </select>

                <button
                  onClick={() => handleSellTower(selectedTower.id)}
                  className="pixel-btn bg-rose-600 text-white px-3 py-2 min-h-[38px] text-xs font-bold flex items-center gap-1"
                  title="Recall for 70% Battle Cash refund"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Recall
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Learn New Move / Replace Old Move Modal */}
      {pendingMoveQueue.length > 0 && (() => {
        const prompt = pendingMoveQueue[0];
        const tw = towersRef.current.find((t) => t.id === prompt.towerId);
        if (!tw) return null;

        return (
          <div className="fixed inset-0 z-50 bg-slate-950/85 flex items-center justify-center p-2.5 sm:p-4">
            <div className="pixel-panel bg-slate-900 p-4 sm:p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto space-y-3 sm:space-y-4">
              <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
                <div className="bg-slate-950 border border-slate-700 p-1">
                  <PokemonSprite spriteId={prompt.spriteId} alt={prompt.towerName} size={56} />
                </div>
                <div>
                  <div className="text-xs text-amber-300 font-bold">
                    Level {prompt.learnLevel} Move Unlocked
                  </div>
                  <h3 className="font-pixel text-xl font-bold text-white">
                    {prompt.towerName} wants to learn {prompt.newMove.name}!
                  </h3>
                </div>
              </div>

              {/* New Move Preview */}
              <div className="bg-slate-950 border-2 border-emerald-500 p-3 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-emerald-300 text-sm">
                    New Move: {prompt.newMove.name}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <TypeBadge type={prompt.newMove.type} compact />
                    <span className="font-mono-num text-slate-300">
                      {prompt.newMove.powerMultiplier.toFixed(2)}x · {prompt.newMove.cooldown.toFixed(1)}s CD ·{' '}
                      {prompt.newMove.category === 'physical' ? 'Physical' : 'Special'}
                    </span>
                  </div>
                </div>
                <p className="text-slate-300">{prompt.newMove.description}</p>
              </div>

              <div className="text-xs text-slate-400">
                Select an existing move below to replace it, or keep your current 4 moves:
              </div>

              {/* 4 Current Moves to Replace */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {tw.moves.map((oldMv, idx) => (
                  <button
                    key={oldMv.id}
                    onClick={() => handleReplaceMove(idx)}
                    className="pixel-btn bg-slate-950 hover:bg-slate-800 text-left p-2.5 border-2 border-slate-700 hover:border-amber-400 space-y-1"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-white">Replace: {oldMv.name}</span>
                      <span className="font-mono-num text-slate-400">
                        {oldMv.powerMultiplier.toFixed(2)}x
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[10px]">
                      <TypeBadge type={oldMv.type} compact />
                      <span className="text-slate-400">
                        {oldMv.cooldown.toFixed(1)}s CD · {oldMv.category === 'physical' ? 'Physical' : 'Special'}
                        {oldMv.aoeRadius > 0 ? ' · AoE' : ''}
                      </span>
                    </div>
                  </button>
                ))}
              </div>

              <div className="flex justify-end pt-2 border-t border-slate-800">
                <button
                  onClick={() => handleReplaceMove(null)}
                  className="pixel-btn bg-slate-700 text-slate-100 px-4 py-2 text-xs font-bold"
                >
                  Keep Old Moves (Skip)
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
