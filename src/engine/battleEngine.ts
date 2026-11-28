import { getItemById } from '../data/items';
import { getNatureMultiplier } from '../data/natures';
import {
  ETERNAMAX_BOSS,
  ETERNATUS_BOSS,
  getCastformWeatherAppearance,
  getSpeciesById,
  LEGENDARY_BOSSES,
  WILD_ENEMIES,
} from '../data/pokemonRoster';
import { getTypeEffectiveness } from '../data/typeChart';
import { getBossSkills } from '../data/bossSkills';
import {
  ActiveSkill,
  BaseStats,
  BossSkill,
  DamageCategory,
  GameMode,
  MapDef,
  MegaForm,
  MegaTrialDef,
  NatureDef,
  OwnedPokemon,
  PassiveSkill,
  PokemonSpecies,
  PokemonType,
  WeatherType,
} from '../types/pokemon';

export interface EffectiveTowerForm {
  displayName: string;
  spriteId: number;
  types: PokemonType[];
  category: DamageCategory;
  stats: BaseStats;
  passive: PassiveSkill;
  active?: ActiveSkill;
  megaActive?: ActiveSkill;
  evolutionStage: 1 | 2 | 3;
  isMega: boolean;
  canMegaEvolve: boolean;
}

export const MAX_POKEMON_LEVEL = 20;

export function getSpeciesMegaForms(species: PokemonSpecies): MegaForm[] {
  if (species.megaForms && species.megaForms.length > 0) return species.megaForms;
  return species.megaForm ? [species.megaForm] : [];
}

export function getActiveMegaForm(
  species: PokemonSpecies,
  equippedMegaStoneId: string | null
): MegaForm | undefined {
  if (!equippedMegaStoneId) return undefined;
  return getSpeciesMegaForms(species).find((mf) => mf.megaStoneId === equippedMegaStoneId);
}

export function computeTowerForm(
  owned: OwnedPokemon,
  level: number,
  isMega: boolean,
  weather: WeatherType,
  nature: NatureDef,
  hasMegaRing: boolean
): EffectiveTowerForm {
  const effectiveLevel = Math.min(MAX_POKEMON_LEVEL, Math.max(1, level));
  const species = getSpeciesById(owned.speciesId)!;
  let displayName = species.name;
  let spriteId = species.spriteId;
  let types = [...species.types];
  let category: DamageCategory = species.category;
  let baseStats = { ...species.stats };
  let passive = species.passive;
  let active: ActiveSkill | undefined = species.active;
  let megaActive: ActiveSkill | undefined = undefined;
  let evolutionStage: 1 | 2 | 3 = 1;

  // Evolution milestones at Lv 7 and Lv 16
  if (effectiveLevel >= 16 && species.evolvesAt16) {
    evolutionStage = 3;
    displayName = species.evolvesAt16.name;
    spriteId = species.evolvesAt16.spriteId;
    types = [...species.evolvesAt16.types];
    baseStats = { ...species.evolvesAt16.stats };
    if (species.evolvesAt16.passive) passive = species.evolvesAt16.passive;
    if (species.evolvesAt16.active) active = species.evolvesAt16.active;
  } else if (effectiveLevel >= 7 && species.evolvesAt7) {
    evolutionStage = 2;
    displayName = species.evolvesAt7.name;
    spriteId = species.evolvesAt7.spriteId;
    types = [...species.evolvesAt7.types];
    baseStats = { ...species.evolvesAt7.stats };
  }

  // Castform weather transformation
  if (species.weatherTransform) {
    const appearance = getCastformWeatherAppearance(weather);
    spriteId = appearance.spriteId;
    types = appearance.types;
    displayName = appearance.label;
  }

  // Mega Evolution / Primal Reversion check
  const matchedMega = getActiveMegaForm(species, owned.equippedMegaStoneId);
  const canMegaEvolve =
    !isMega &&
    hasMegaRing &&
    !!matchedMega &&
    (effectiveLevel >= 16 || (!species.evolvesAt7 && !species.evolvesAt16));

  if (isMega && matchedMega) {
    displayName = matchedMega.name;
    spriteId = matchedMega.spriteId;
    types = [...matchedMega.types];
    if (matchedMega.category) category = matchedMega.category;
    baseStats = { ...matchedMega.stats };
    passive = matchedMega.passive;
    if (active) {
      megaActive = matchedMega.active;
    } else {
      active = matchedMega.active;
    }
  }

  // Scale stats by level, stars (duplicates), Nature, and Equipped Held Item
  const levelScale = 1 + (effectiveLevel - 1) * 0.14;
  const starScale = 1 + (owned.stars - 1) * 0.12;
  const item = getItemById(owned.equippedItemId);

  const calcAttackStat = (key: 'atk' | 'spAtk') => {
    const raw = baseStats[key] * levelScale * starScale * getNatureMultiplier(nature, key);
    const pctBonus = 1 + (item?.statMultipliers?.[key] ?? 0);
    const flatBonus = item?.statBoosts?.[key] ?? 0;
    return Math.round(raw * pctBonus + flatBonus * (1 + (effectiveLevel - 1) * 0.04));
  };

  const rawRange = baseStats.range * getNatureMultiplier(nature, 'range');
  const rangePctBonus = 1 + (item?.statMultipliers?.range ?? 0);
  const rangeFlatBonus = (item?.statBoosts?.range ?? 0) + (item?.rangeBonus ?? 0);
  const computedRange = Number(Math.max(1.5, rawRange * rangePctBonus + rangeFlatBonus).toFixed(2));

  return {
    displayName,
    spriteId,
    types,
    category,
    stats: {
      atk: calcAttackStat('atk'),
      spAtk: calcAttackStat('spAtk'),
      range: computedRange,
    },
    passive,
    active,
    megaActive,
    evolutionStage,
    isMega,
    canMegaEvolve,
  };
}

export function getUpgradeCost(currentLevel: number): number {
  return Math.round(45 + currentLevel * 28 + Math.pow(currentLevel, 1.35) * 6);
}

export function getWeatherDamageMultiplier(
  attackType: PokemonType,
  weather: WeatherType
): number {
  if (weather === 'sun') {
    if (attackType === 'fire') return 1.35;
    if (attackType === 'water') return 0.75;
  } else if (weather === 'rain') {
    if (attackType === 'water') return 1.35;
    if (attackType === 'fire') return 0.75;
  } else if (weather === 'sandstorm') {
    if (attackType === 'rock' || attackType === 'ground' || attackType === 'steel') return 1.25;
  } else if (weather === 'hail') {
    if (attackType === 'ice') return 1.35;
  } else if (weather === 'wind') {
    if (attackType === 'flying' || attackType === 'dragon') return 1.3;
  }
  return 1.0;
}

export interface WaveSpawnItem {
  id: number;
  spriteId: number;
  name: string;
  types: PokemonType[];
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
}

export function buildWaveEnemies(
  wave: number,
  mode: GameMode,
  map: MapDef,
  trial?: MegaTrialDef
): WaveSpawnItem[] {
  const list: WaveSpawnItem[] = [];
  const trialTierConfig: Record<
    string,
    { diffMult: number; bossHpMult: number; bossDef: number; bossSpeed: number; enemyDefBonus: number; speedMult: number }
  > = {
    Medium: { diffMult: 2.05, bossHpMult: 0.72, bossDef: 125, bossSpeed: 1.25, enemyDefBonus: 12, speedMult: 1.05 },
    Hard: { diffMult: 2.45, bossHpMult: 0.90, bossDef: 140, bossSpeed: 1.32, enemyDefBonus: 20, speedMult: 1.08 },
    High: { diffMult: 2.85, bossHpMult: 1.08, bossDef: 155, bossSpeed: 1.38, enemyDefBonus: 28, speedMult: 1.12 },
    'Very High': { diffMult: 3.30, bossHpMult: 1.30, bossDef: 170, bossSpeed: 1.44, enemyDefBonus: 36, speedMult: 1.16 },
    Extreme: { diffMult: 3.90, bossHpMult: 1.65, bossDef: 190, bossSpeed: 1.52, enemyDefBonus: 48, speedMult: 1.22 },
  };
  const trialCfg =
    mode === 'trial' && trial
      ? trialTierConfig[trial.recommendedPower] || trialTierConfig.High
      : undefined;

  const diffMult =
    mode === 'normal'
      ? 0.8 + map.difficulty * 0.25
      : mode === 'trial' && trialCfg
      ? trialCfg.diffMult
      : 1.0;
  // Exponential + linear smooth scaling
  const waveScale = Math.pow(1.12, wave - 1) * (1 + wave * 0.08) * diffMult;

  // Trial Mode: 10 intense waves total, Wave 5 Vanguard Miniboss, Wave 10 Mega/Primal Boss
  if (mode === 'trial' && trial && trialCfg) {
    const count = 10 + Math.floor(wave * 2.4);
    const waveDefBonus = trialCfg.enemyDefBonus + Math.floor(wave * 3.5);
    for (let i = 0; i < count; i++) {
      const tpl = WILD_ENEMIES[(wave * 3 + i) % WILD_ENEMIES.length];
      list.push({
        id: tpl.id,
        spriteId: tpl.spriteId,
        name: tpl.name,
        types: tpl.types,
        maxHp: Math.round(tpl.baseHp * waveScale * 1.15),
        speed: Number((tpl.speed * trialCfg.speedMult).toFixed(2)),
        def: tpl.def + waveDefBonus,
        spDef: tpl.spDef + waveDefBonus,
        rewardCash: Math.round(tpl.rewardCash + wave * 1.3),
        isBoss: false,
      });
    }
    if (wave === 5) {
      list.push({
        id: map.minibossId,
        spriteId: map.minibossId,
        name: `${map.minibossName} (Trial Vanguard)`,
        types: trial.bossTypes,
        maxHp: Math.round(2400 * waveScale * trialCfg.bossHpMult),
        speed: Number((trialCfg.bossSpeed * 1.05).toFixed(2)),
        def: Math.round(trialCfg.bossDef * 0.8),
        spDef: Math.round(trialCfg.bossDef * 0.8),
        rewardCash: 260,
        isBoss: true,
        isMiniboss: true,
        bossSkills: getBossSkills({
          speciesOrBossId: map.minibossId,
          spriteId: map.minibossId,
          types: trial.bossTypes,
          isMiniboss: true,
        }),
      });
    }
    if (wave === 10) {
      list.push({
        id: trial.targetSpeciesId,
        spriteId: trial.bossSpriteId,
        name: trial.bossName,
        types: trial.bossTypes,
        maxHp: Math.round(6800 * waveScale * trialCfg.bossHpMult),
        speed: trialCfg.bossSpeed,
        def: trialCfg.bossDef,
        spDef: trialCfg.bossDef,
        rewardCash: 600,
        isBoss: true,
        bossSkills: getBossSkills({
          speciesOrBossId: trial.targetSpeciesId,
          spriteId: trial.bossSpriteId,
          types: trial.bossTypes,
        }),
      });
    }
    return list;
  }

  // Normal Mode: 25 waves, Wave 10 Miniboss, Wave 25 Map Legendary Boss
  if (mode === 'normal') {
    const count = 7 + Math.floor(wave * 0.9);
    for (let i = 0; i < count; i++) {
      const tpl = WILD_ENEMIES[(wave * 5 + i + map.difficulty) % WILD_ENEMIES.length];
      list.push({
        id: tpl.id,
        spriteId: tpl.spriteId,
        name: tpl.name,
        types: tpl.types,
        maxHp: Math.round(tpl.baseHp * waveScale),
        speed: tpl.speed,
        def: tpl.def,
        spDef: tpl.spDef,
        rewardCash: Math.round(tpl.rewardCash + wave),
        isBoss: false,
      });
    }

    if (wave === 10) {
      const miniType =
        map.id === 'kanto_cerulean'
          ? 'psychic'
          : map.id === 'hoenn_ancient_tomb'
          ? 'steel'
          : map.weather === 'sun'
          ? 'fire'
          : map.weather === 'rain'
          ? 'water'
          : map.weather === 'hail'
          ? 'ice'
          : map.weather === 'sandstorm'
          ? 'rock'
          : map.weather === 'wind'
          ? 'dragon'
          : 'electric';
      list.push({
        id: map.minibossId,
        spriteId: map.minibossId,
        name: `${map.minibossName} (Miniboss)`,
        types: [miniType],
        maxHp: Math.round(1150 * waveScale * 0.65),
        speed: 1.35,
        def: 80,
        spDef: 80,
        rewardCash: 180,
        isBoss: true,
        isMiniboss: true,
        bossSkills: getBossSkills({
          speciesOrBossId: map.minibossId,
          spriteId: map.minibossId,
          types: [miniType],
          isMiniboss: true,
        }),
      });
    }

    if (wave === 25) {
      const bossTpl =
        LEGENDARY_BOSSES.find((b) => b.id === map.legendaryBossId) || LEGENDARY_BOSSES[0];
      list.push({
        id: bossTpl.id,
        spriteId: bossTpl.spriteId,
        name: bossTpl.name,
        types: bossTpl.types,
        maxHp: Math.round(bossTpl.baseHp * diffMult * 1.45),
        speed: bossTpl.speed,
        def: bossTpl.def,
        spDef: bossTpl.spDef,
        rewardCash: bossTpl.rewardCash,
        isBoss: true,
        bossSkills: getBossSkills({
          speciesOrBossId: bossTpl.id,
          spriteId: bossTpl.spriteId,
          types: bossTpl.types,
        }),
      });
    }
    return list;
  }

  // Endless Mode: Smooth quadratic progression to Wave 100 (winnable at Lv.20), then post-100 Mega ramp
  const baseCount = Math.min(24, 7 + Math.floor(wave * 0.4));
  const isBossWave = wave % 25 === 0;
  const count = isBossWave ? Math.max(8, Math.floor(baseCount * 0.65)) : baseCount;

  const basePoly = 0.85 + (wave - 1) * 0.36 + Math.pow(wave - 1, 2) * 0.0115;
  const post100 = wave > 100 ? Math.pow(1.032, wave - 100) : 1;
  const endlessScale = basePoly * post100;
  const bonusDef = wave > 40 ? Math.min(60, Math.floor((wave - 40) * 0.5)) : 0;

  for (let i = 0; i < count; i++) {
    const tpl = WILD_ENEMIES[(wave * 7 + i) % WILD_ENEMIES.length];
    list.push({
      id: tpl.id,
      spriteId: tpl.spriteId,
      name: tpl.name,
      types: tpl.types,
      maxHp: Math.round(tpl.baseHp * endlessScale),
      speed: Math.min(2.45, tpl.speed * (1 + Math.min(wave, 120) * 0.0018)),
      def: tpl.def + bonusDef,
      spDef: tpl.spDef + bonusDef,
      rewardCash: Math.round(tpl.rewardCash + wave * 1.6),
      isBoss: false,
    });
  }

  if (wave === 200) {
    list.push({
      id: ETERNAMAX_BOSS.id,
      spriteId: ETERNAMAX_BOSS.spriteId,
      name: 'Eternamax Eternatus (Wave 200 Boss)',
      types: ETERNAMAX_BOSS.types,
      maxHp: Math.round(ETERNAMAX_BOSS.baseHp * endlessScale * 0.22),
      speed: ETERNAMAX_BOSS.speed,
      def: ETERNAMAX_BOSS.def,
      spDef: ETERNAMAX_BOSS.spDef,
      rewardCash: ETERNAMAX_BOSS.rewardCash,
      isBoss: true,
      isEternamax: true,
      bossSkills: getBossSkills({
        speciesOrBossId: ETERNAMAX_BOSS.id,
        spriteId: ETERNAMAX_BOSS.spriteId,
        types: ETERNAMAX_BOSS.types,
        isEternamax: true,
      }),
    });
  } else if (wave === 100) {
    list.push({
      id: ETERNATUS_BOSS.id,
      spriteId: ETERNATUS_BOSS.spriteId,
      name: 'Eternatus (Wave 100 Boss)',
      types: ETERNATUS_BOSS.types,
      maxHp: Math.round(ETERNATUS_BOSS.baseHp * endlessScale * 0.255),
      speed: 1.15,
      def: ETERNATUS_BOSS.def,
      spDef: ETERNATUS_BOSS.spDef,
      rewardCash: 1200,
      isBoss: true,
      isEternatus: true,
      bossSkills: getBossSkills({
        speciesOrBossId: ETERNATUS_BOSS.id,
        spriteId: ETERNATUS_BOSS.spriteId,
        types: ETERNATUS_BOSS.types,
        isEternatus: true,
      }),
    });
  } else if (isBossWave) {
    const randomBoss =
      LEGENDARY_BOSSES[Math.floor(Math.random() * LEGENDARY_BOSSES.length)];
    list.push({
      id: randomBoss.id,
      spriteId: randomBoss.spriteId,
      name: `${randomBoss.name} (Boss Wave ${wave})`,
      types: randomBoss.types,
      maxHp: Math.round(randomBoss.baseHp * endlessScale * 0.65),
      speed: Math.min(1.4, randomBoss.speed),
      def: randomBoss.def + Math.floor(bonusDef * 0.5),
      spDef: randomBoss.spDef + Math.floor(bonusDef * 0.5),
      rewardCash: randomBoss.rewardCash + wave * 5,
      isBoss: true,
      bossSkills: getBossSkills({
        speciesOrBossId: randomBoss.id,
        spriteId: randomBoss.spriteId,
        types: randomBoss.types,
      }),
    });
  }

  return list;
}

export function calculateDamage(params: {
  attackStat: number;
  attackType: PokemonType;
  defenderTypes: PokemonType[];
  defenderDefenseStat: number;
  weather: WeatherType;
  powerMult: number;
  armorShredRatio: number;
  armorBroken: boolean;
  armorPierce?: number;
  isCrit: boolean;
  superEffectiveBonus: number;
  typeBoostMult: number;
  weatherPassiveBonus: number;
  damageBonus?: number;
}): { damage: number; effectiveness: number } {
  const eff = getTypeEffectiveness(params.attackType, params.defenderTypes);
  const weatherMult = getWeatherDamageMultiplier(params.attackType, params.weather);
  const effectiveDef =
    params.defenderDefenseStat *
    (1 -
      Math.min(
        0.8,
        params.armorShredRatio + (params.armorBroken ? 0.35 : 0) + (params.armorPierce ?? 0)
      ));

  const defFactor = 100 / (100 + Math.max(0, effectiveDef));
  let dmg =
    params.attackStat *
    1.52 *
    params.powerMult *
    defFactor *
    eff *
    weatherMult *
    params.typeBoostMult *
    (1 + params.weatherPassiveBonus) *
    (1 + (params.damageBonus ?? 0));

  if (eff > 1) {
    dmg *= 1 + params.superEffectiveBonus;
  }
  if (params.isCrit) {
    dmg *= 1.65;
  }

  return {
    damage: Math.max(4, Math.round(dmg)),
    effectiveness: eff,
  };
}
