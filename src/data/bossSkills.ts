import { BossSkill, PokemonType } from '../types/pokemon';

const BOSS_SKILL_POOL: Record<string, BossSkill> = {
  // Electric / Flying
  thunder_wave: {
    id: 'boss_thunder_wave',
    name: 'Thunder Wave',
    type: 'electric',
    effect: 'stun_towers',
    cooldown: 8.5,
    radius: 3.4,
    duration: 1.8,
    maxTargets: 3,
    description: 'Paralyzes up to 3 nearby Pokémon towers for 1.8s.',
  },
  tailwind: {
    id: 'boss_tailwind',
    name: 'Tailwind Surge',
    type: 'flying',
    effect: 'haste',
    cooldown: 9.5,
    radius: 3.5,
    duration: 3.2,
    value: 0.45,
    description: 'Cleanses Slow and boosts movement speed by +45% for 3.2s.',
  },

  // Ice
  sheer_cold: {
    id: 'boss_sheer_cold',
    name: 'Blizzard Freeze',
    type: 'ice',
    effect: 'stun_towers',
    cooldown: 9.0,
    radius: 3.4,
    duration: 2.0,
    maxTargets: 3,
    description: 'Freezes up to 3 nearby Pokémon towers solid for 2.0s.',
  },
  aurora_veil: {
    id: 'boss_aurora_veil',
    name: 'Aurora Veil',
    type: 'ice',
    effect: 'shield',
    cooldown: 11.0,
    radius: 2.8,
    duration: 6.5,
    value: 0.12,
    description: 'Projects an icy barrier absorbing 12% Max HP damage.',
  },

  // Fire
  heat_wave: {
    id: 'boss_heat_wave',
    name: 'Heat Wave',
    type: 'fire',
    effect: 'slow_towers',
    cooldown: 8.5,
    radius: 3.6,
    duration: 4.5,
    value: 0.32,
    description: 'Scorches nearby towers, slowing their attack speed by 32% for 4.5s.',
  },
  flame_charge: {
    id: 'boss_flame_charge',
    name: 'Flame Charge',
    type: 'fire',
    effect: 'haste',
    cooldown: 9.0,
    radius: 3.0,
    duration: 3.0,
    value: 0.45,
    description: 'Cleanses debuffs and charges forward +45% faster for 3.0s.',
  },

  // Water
  origin_pulse: {
    id: 'boss_origin_pulse',
    name: 'Origin Pulse',
    type: 'water',
    effect: 'stun_towers',
    cooldown: 8.5,
    radius: 3.6,
    duration: 1.9,
    maxTargets: 3,
    description: 'Tidal shockwave stuns up to 3 nearby towers for 1.9s.',
  },
  aqua_ring: {
    id: 'boss_aqua_ring',
    name: 'Aqua Ring',
    type: 'water',
    effect: 'heal',
    cooldown: 11.5,
    radius: 2.8,
    value: 0.07,
    description: 'Cleanses Burn/Poison and restores 7% Max HP.',
  },

  // Ground / Rock / Steel
  precipice_blades: {
    id: 'boss_precipice_blades',
    name: 'Precipice Blades',
    type: 'ground',
    effect: 'stun_towers',
    cooldown: 8.8,
    radius: 3.7,
    duration: 2.0,
    maxTargets: 4,
    description: 'Erupts magma pillars that stun up to 4 towers for 2.0s.',
  },
  iron_defense: {
    id: 'boss_iron_defense',
    name: 'Iron Fortress',
    type: 'steel',
    effect: 'armor_fortify',
    cooldown: 10.5,
    radius: 3.0,
    duration: 5.0,
    value: 0.6,
    description: 'Hardens DEF & SpDEF by +60% for 5.0s and cleanses Armor Break.',
  },
  stone_barrier: {
    id: 'boss_stone_barrier',
    name: 'Ancient Aegis',
    type: 'rock',
    effect: 'shield',
    cooldown: 11.5,
    radius: 2.8,
    duration: 6.5,
    value: 0.13,
    description: 'Raises a monolith shield absorbing 13% Max HP damage.',
  },

  // Psychic / Fairy
  psystrike: {
    id: 'boss_psystrike',
    name: 'Psystrike',
    type: 'psychic',
    effect: 'stun_towers',
    cooldown: 8.5,
    radius: 3.6,
    duration: 2.0,
    maxTargets: 3,
    description: 'Psychic shockwave disables up to 3 nearby towers for 2.0s.',
  },
  recover: {
    id: 'boss_recover',
    name: 'Cosmic Recover',
    type: 'psychic',
    effect: 'heal',
    cooldown: 11.5,
    radius: 2.8,
    value: 0.075,
    description: 'Cleanses status ailments and restores 7.5% Max HP.',
  },
  moonlight_veil: {
    id: 'boss_moonlight_veil',
    name: 'Dazzling Veil',
    type: 'fairy',
    effect: 'shield',
    cooldown: 10.5,
    radius: 3.0,
    duration: 6.0,
    value: 0.12,
    description: 'Projects a fairy barrier absorbing 12% Max HP damage.',
  },

  // Grass / Poison / Ghost / Dark
  sleep_powder: {
    id: 'boss_sleep_powder',
    name: 'Spore Cloud',
    type: 'grass',
    effect: 'stun_towers',
    cooldown: 9.0,
    radius: 3.4,
    duration: 2.1,
    maxTargets: 3,
    description: 'Puts up to 3 nearby towers to sleep for 2.1s.',
  },
  synthesis: {
    id: 'boss_synthesis',
    name: 'Synthesis',
    type: 'grass',
    effect: 'heal',
    cooldown: 11.0,
    radius: 2.8,
    value: 0.08,
    description: 'Cleanses Burn/Poison and regenerates 8% Max HP.',
  },
  shadow_curse: {
    id: 'boss_shadow_curse',
    name: 'Shadow Tag',
    type: 'ghost',
    effect: 'slow_towers',
    cooldown: 8.5,
    radius: 3.8,
    duration: 4.8,
    value: 0.36,
    description: 'Curses nearby towers, reducing attack speed by 36% for 4.8s.',
  },
  night_rush: {
    id: 'boss_night_rush',
    name: 'Phantom Rush',
    type: 'dark',
    effect: 'haste',
    cooldown: 9.0,
    radius: 3.2,
    duration: 3.0,
    value: 0.48,
    description: 'Breaks free from Slow/Stun and dashes +48% faster for 3.0s.',
  },

  // Dragon / Fighting / Mega Specials
  dragon_ascent: {
    id: 'boss_dragon_ascent',
    name: 'Dragon Ascent',
    type: 'flying',
    effect: 'haste',
    cooldown: 9.0,
    radius: 3.6,
    duration: 3.2,
    value: 0.5,
    description: 'Soars at +50% speed for 3.2s and cleanses movement debuffs.',
  },
  draco_roar: {
    id: 'boss_draco_roar',
    name: 'Draco Meteor',
    type: 'dragon',
    effect: 'stun_towers',
    cooldown: 8.8,
    radius: 3.8,
    duration: 1.9,
    maxTargets: 4,
    description: 'Calls down meteors that stun up to 4 towers for 1.9s.',
  },
  call_allies: {
    id: 'boss_call_allies',
    name: 'Call Vanguard',
    type: 'dark',
    effect: 'summon',
    cooldown: 13.0,
    radius: 2.5,
    value: 2,
    description: 'Summons 2 fast escort Pokémon along the path.',
  },
  eternabeam: {
    id: 'boss_eternabeam',
    name: 'Eternabeam',
    type: 'dragon',
    effect: 'overload',
    cooldown: 9.0,
    radius: 4.2,
    duration: 2.1,
    value: 0.1,
    maxTargets: 4,
    description: 'Unleashes Eternamax energy: stuns 4 towers, weakens nearby allies, & gains a 10% shield.',
  },
  dynamax_summon: {
    id: 'boss_dynamax_summon',
    name: 'Dynamax Swarm',
    type: 'poison',
    effect: 'summon',
    cooldown: 12.5,
    radius: 3.0,
    value: 3,
    description: 'Summons 3 Dynamax-empowered minions directly onto the path.',
  },
  max_cannon: {
    id: 'boss_max_cannon',
    name: 'Eternamax Cannon',
    type: 'dragon',
    effect: 'overload',
    cooldown: 8.5,
    radius: 5.0,
    duration: 2.4,
    value: 0.12,
    maxTargets: 5,
    description: 'Fires cataclysmic Eternamax energy: stuns 5 towers, weakens nearby allies, & gains a 12% shield.',
  },
  cosmic_barrier: {
    id: 'boss_cosmic_barrier',
    name: 'Galactic Aegis',
    type: 'poison',
    effect: 'armor_fortify',
    cooldown: 10.0,
    radius: 3.8,
    duration: 5.5,
    value: 0.75,
    description: 'Hardens cosmic armor (+75% DEF & SpDEF for 5.5s) and cleanses Armor Break.',
  },
  eternamax_cataclysm: {
    id: 'boss_eternamax_cataclysm',
    name: 'Darkest Day Surge',
    type: 'dragon',
    effect: 'slow_towers',
    cooldown: 9.0,
    radius: 5.2,
    duration: 5.0,
    value: 0.42,
    description: 'Warps spacetime across the nexus, slowing tower attack speed by 42% for 5.0s.',
  },
};

export function getBossSkills(params: {
  speciesOrBossId: number;
  spriteId: number;
  types: PokemonType[];
  isMiniboss?: boolean;
  isEternatus?: boolean;
  isEternamax?: boolean;
}): BossSkill[] {
  const { speciesOrBossId, spriteId, types, isMiniboss, isEternatus, isEternamax } = params;

  if (isEternamax || speciesOrBossId === 10190 || spriteId === 10190) {
    return [
      BOSS_SKILL_POOL.max_cannon,
      BOSS_SKILL_POOL.cosmic_barrier,
      BOSS_SKILL_POOL.eternamax_cataclysm,
      BOSS_SKILL_POOL.dynamax_summon,
    ];
  }

  if (isEternatus || speciesOrBossId === 890) {
    return [
      BOSS_SKILL_POOL.eternabeam,
      BOSS_SKILL_POOL.iron_defense,
      BOSS_SKILL_POOL.dynamax_summon,
    ];
  }

  // Specific Mega Trial & Legendary Boss kits by spriteId or speciesId
  const key = spriteId >= 10000 ? spriteId : speciesOrBossId;

  switch (key) {
    case 145: // Zapdos
    case 26: // Raichu
      return isMiniboss
        ? [BOSS_SKILL_POOL.thunder_wave]
        : [BOSS_SKILL_POOL.thunder_wave, BOSS_SKILL_POOL.tailwind];

    case 144: // Articuno
    case 131: // Lapras
    case 365: // Walrein
    case 378: // Regice
      return isMiniboss
        ? [BOSS_SKILL_POOL.sheer_cold]
        : [BOSS_SKILL_POOL.sheer_cold, BOSS_SKILL_POOL.aurora_veil];

    case 146: // Moltres
    case 59: // Arcanine
    case 10034: // Mega Charizard X
    case 10035: // Mega Charizard Y
    case 10050: // Mega Blaziken
      return isMiniboss
        ? [BOSS_SKILL_POOL.heat_wave]
        : [BOSS_SKILL_POOL.heat_wave, BOSS_SKILL_POOL.flame_charge];

    case 382: // Kyogre
    case 10077: // Primal Kyogre
    case 10036: // Mega Blastoise
    case 10064: // Mega Swampert
    case 10041: // Mega Gyarados
    case 350: // Milotic
      return isMiniboss
        ? [BOSS_SKILL_POOL.origin_pulse]
        : [BOSS_SKILL_POOL.origin_pulse, BOSS_SKILL_POOL.aqua_ring];

    case 383: // Groudon
    case 10078: // Primal Groudon
      return [BOSS_SKILL_POOL.precipice_blades, BOSS_SKILL_POOL.iron_defense];

    case 384: // Rayquaza
    case 10079: // Mega Rayquaza
    case 10089: // Mega Salamence
    case 373: // Salamence
    case 10063: // Mega Latios
      return isMiniboss
        ? [BOSS_SKILL_POOL.draco_roar]
        : [BOSS_SKILL_POOL.draco_roar, BOSS_SKILL_POOL.dragon_ascent];

    case 150: // Mewtwo
    case 10043: // Mega Mewtwo X
    case 10044: // Mega Mewtwo Y
    case 10037: // Mega Alakazam
    case 65: // Alakazam
      return isMiniboss
        ? [BOSS_SKILL_POOL.psystrike]
        : [BOSS_SKILL_POOL.psystrike, BOSS_SKILL_POOL.recover];

    case 10051: // Mega Gardevoir
      return [BOSS_SKILL_POOL.psystrike, BOSS_SKILL_POOL.moonlight_veil];

    case 377: // Regirock
    case 379: // Registeel
    case 10053: // Mega Aggron
    case 306: // Aggron
    case 10076: // Mega Metagross
    case 376: // Metagross
    case 10042: // Mega Aerodactyl
      return isMiniboss
        ? [BOSS_SKILL_POOL.iron_defense]
        : [BOSS_SKILL_POOL.stone_barrier, BOSS_SKILL_POOL.iron_defense];

    case 10033: // Mega Venusaur
      return [BOSS_SKILL_POOL.sleep_powder, BOSS_SKILL_POOL.synthesis];

    case 10038: // Mega Gengar
      return [BOSS_SKILL_POOL.shadow_curse, BOSS_SKILL_POOL.night_rush];

    case 10065: // Mega Sceptile
      return [BOSS_SKILL_POOL.draco_roar, BOSS_SKILL_POOL.synthesis];

    case 10057: // Mega Absol
      return [BOSS_SKILL_POOL.night_rush, BOSS_SKILL_POOL.call_allies];

    default: {
      // Type-based fallback
      const primary = types[0] || 'normal';
      const firstSkill: BossSkill =
        primary === 'electric'
          ? BOSS_SKILL_POOL.thunder_wave
          : primary === 'ice'
          ? BOSS_SKILL_POOL.sheer_cold
          : primary === 'fire'
          ? BOSS_SKILL_POOL.heat_wave
          : primary === 'water'
          ? BOSS_SKILL_POOL.origin_pulse
          : primary === 'ground'
          ? BOSS_SKILL_POOL.precipice_blades
          : primary === 'psychic'
          ? BOSS_SKILL_POOL.psystrike
          : primary === 'grass'
          ? BOSS_SKILL_POOL.sleep_powder
          : primary === 'ghost' || primary === 'dark'
          ? BOSS_SKILL_POOL.shadow_curse
          : primary === 'dragon' || primary === 'flying'
          ? BOSS_SKILL_POOL.draco_roar
          : BOSS_SKILL_POOL.iron_defense;

      if (isMiniboss) return [firstSkill];

      const secondSkill: BossSkill =
        primary === 'water' || primary === 'grass' || primary === 'psychic'
          ? BOSS_SKILL_POOL.recover
          : primary === 'steel' || primary === 'rock' || primary === 'ice'
          ? BOSS_SKILL_POOL.stone_barrier
          : BOSS_SKILL_POOL.tailwind;

      return [firstSkill, secondSkill];
    }
  }
}

export function getPhase2EnrageSkill(types: PokemonType[]): BossSkill {
  const primary = types[0] || 'dragon';
  return {
    id: 'boss_phase2_enrage',
    name: 'Phase 2 Enrage',
    type: primary,
    effect: 'overload',
    cooldown: 999,
    radius: 4.0,
    duration: 2.0,
    value: 0.1,
    maxTargets: 3,
    description: 'Enrages below 50% HP: gains a 10% shield, haste, and stuns nearby towers!',
  };
}
