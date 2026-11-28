import { NatureDef } from '../types/pokemon';

export const NATURES: NatureDef[] = [
  {
    id: 'adamant',
    name: 'Adamant',
    vnName: 'Adamant',
    plusStat: 'atk',
    minusStat: 'spAtk',
    description: '+15% ATK, -10% SP.ATK',
  },
  {
    id: 'modest',
    name: 'Modest',
    vnName: 'Modest',
    plusStat: 'spAtk',
    minusStat: 'atk',
    description: '+15% SP.ATK, -10% ATK',
  },
  {
    id: 'jolly',
    name: 'Jolly',
    vnName: 'Jolly',
    plusStat: 'range',
    minusStat: 'spAtk',
    description: '+15% Range, -10% SP.ATK',
  },
  {
    id: 'timid',
    name: 'Timid',
    vnName: 'Timid',
    plusStat: 'range',
    minusStat: 'atk',
    description: '+15% Range, -10% ATK',
  },
  {
    id: 'brave',
    name: 'Brave',
    vnName: 'Brave',
    plusStat: 'atk',
    minusStat: 'range',
    description: '+15% ATK, -10% Range',
  },
  {
    id: 'quiet',
    name: 'Quiet',
    vnName: 'Quiet',
    plusStat: 'spAtk',
    minusStat: 'range',
    description: '+15% SP.ATK, -10% Range',
  },
  {
    id: 'hardy',
    name: 'Hardy',
    vnName: 'Hardy',
    description: 'Balanced stats (Neutral)',
  },
  {
    id: 'serious',
    name: 'Serious',
    vnName: 'Serious',
    description: 'Balanced stats (Neutral)',
  },
];

export function rollRandomNature(): NatureDef {
  return NATURES[Math.floor(Math.random() * NATURES.length)];
}

export function getNatureMultiplier(
  nature: NatureDef,
  stat: 'atk' | 'spAtk' | 'range'
): number {
  if (nature.plusStat === stat) return 1.15;
  if (nature.minusStat === stat) return 0.9;
  return 1.0;
}
