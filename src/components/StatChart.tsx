import React from 'react';
import { BaseStats, NatureDef } from '../types/pokemon';

interface StatChartProps {
  stats: BaseStats;
  nature?: NatureDef;
  title?: string;
  compact?: boolean;
  isBaseStats?: boolean;
}

const STAT_ROWS: { key: keyof BaseStats; label: string; shortLabel: string }[] = [
  { key: 'atk', label: 'Attack', shortLabel: 'Attack' },
  { key: 'spAtk', label: 'Sp. Atk', shortLabel: 'Sp. Atk' },
  { key: 'range', label: 'Range', shortLabel: 'Range' },
];

function getStatBarColor(val: number, scaleBase: number): string {
  const normalized = (val / scaleBase) * 200;
  if (normalized < 50) return 'bg-rose-500';
  if (normalized < 80) return 'bg-orange-500';
  if (normalized < 100) return 'bg-amber-400';
  if (normalized < 120) return 'bg-lime-400';
  if (normalized < 150) return 'bg-emerald-500';
  return 'bg-cyan-400';
}

export const StatChart: React.FC<StatChartProps> = ({
  stats,
  nature,
  title,
  compact = false,
  isBaseStats = false,
}) => {
  const offenseTotal = Math.round(stats.atk + stats.spAtk);
  const maxAttackVal = Math.max(stats.atk, stats.spAtk, 1);
  const attackScaleMax = isBaseStats
    ? Math.max(180, maxAttackVal)
    : Math.max(200, Math.ceil(maxAttackVal / 50) * 50);
  const rangeScaleMax = isBaseStats ? 4.5 : Math.max(5.5, Math.ceil(stats.range));

  return (
    <div className={`bg-slate-950 border border-slate-800 ${compact ? 'p-2' : 'p-3'} space-y-1.5`}>
      {title && (
        <div className="flex items-center justify-between text-[11px] font-bold text-slate-300 pb-1 border-b border-slate-800/80">
          <span>{title}</span>
          {nature && (
            <span className="text-[10px] font-normal text-purple-300">
              Nature: {nature.name}
            </span>
          )}
        </div>
      )}

      <div className={compact ? 'space-y-1' : 'space-y-1.5'}>
        {STAT_ROWS.map((row) => {
          const val = stats[row.key];
          const isRange = row.key === 'range';
          const rowScaleMax = isRange ? rangeScaleMax : attackScaleMax;
          const isBoosted = nature?.plusStat === row.key;
          const isLowered = nature?.minusStat === row.key;
          const pct = Math.min(100, Math.max(4, (val / rowScaleMax) * 100));
          const barColor = getStatBarColor(val, rowScaleMax);
          const displayVal = isRange ? Number(val.toFixed(2)) : val;

          return (
            <div
              key={row.key}
              className={`grid items-center gap-2 ${
                compact ? 'grid-cols-[62px_36px_1fr] text-[11px]' : 'grid-cols-[72px_40px_1fr] text-xs'
              }`}
            >
              <div
                className={`font-semibold truncate flex items-center gap-1 ${
                  isBoosted
                    ? 'text-rose-300'
                    : isLowered
                    ? 'text-sky-300'
                    : 'text-slate-300'
                }`}
              >
                <span>{compact ? row.shortLabel : row.label}</span>
                {isBoosted && <span className="text-[9px] text-rose-400">▲</span>}
                {isLowered && <span className="text-[9px] text-sky-400">▼</span>}
              </div>

              <div
                className={`font-mono-num text-right font-bold ${
                  isBoosted
                    ? 'text-rose-200'
                    : isLowered
                    ? 'text-sky-200'
                    : 'text-slate-100'
                }`}
              >
                {displayVal}
              </div>

              <div
                className={`${
                  compact ? 'h-2' : 'h-2.5'
                } bg-slate-900 border border-slate-800 overflow-hidden`}
              >
                <div
                  className={`h-full ${barColor} transition-all duration-200`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div
        className={`flex items-center justify-between pt-1.5 border-t border-slate-800/80 font-mono-num ${
          compact ? 'text-[11px]' : 'text-xs'
        }`}
      >
        <span className="text-slate-400 font-semibold">
          {isBaseStats ? 'Base Offense Total' : 'Offense Total'}
        </span>
        <span className="font-bold text-amber-300">{offenseTotal}</span>
      </div>
    </div>
  );
};
