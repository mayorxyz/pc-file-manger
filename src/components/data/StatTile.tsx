import { cn } from '../../lib/cn';

export interface StatTileProps {
  label: string;
  value: string;
  sublabel?: string;
  delta?: string;
  deltaTone?: 'good' | 'bad' | 'neutral';
  deltaCaption?: string;
  /** Tighter padding & type for dense bento/telemetry strips */
  dense?: boolean;
  className?: string;
}

export function StatTile({
  label,
  value,
  sublabel,
  delta,
  deltaTone = 'neutral',
  deltaCaption,
  dense = false,
  className,
}: StatTileProps) {
  return (
    <div
      className={cn(
        'min-w-0 overflow-hidden bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-[var(--radius-card)] flex flex-col justify-between',
        dense ? 'p-2.5 min-h-[74px] gap-1.5' : 'p-3 min-h-[84px] gap-2',
        className,
      )}
    >
      {/* Top label */}
      <div
        className="font-mono-label truncate min-w-0"
        title={label}
      >
        {label}
      </div>

      {/* Primary metric + optional unit/sublabel */}
      <div className="min-w-0 flex items-baseline gap-1.5 flex-wrap">
        <span
          className={cn(
            'min-w-0 max-w-full leading-none font-medium tracking-[-0.03em] text-[var(--text-primary)] tabular-nums truncate',
            dense ? 'text-[20px]' : 'text-[clamp(20px,2.1vw,24px)]',
          )}
          title={value}
        >
          {value}
        </span>
        {sublabel && (
          <span className="min-w-0 text-[11px] leading-tight text-[var(--text-secondary)] tabular-nums truncate">
            {sublabel}
          </span>
        )}
      </div>

      {/* Footer delta & caption */}
      {(delta || deltaCaption) && (
        <div className="min-w-0 flex items-baseline gap-1.5 text-[11px] leading-tight">
          {delta && (
            <span
              className={cn(
                'shrink-0 font-mono font-medium tabular-nums',
                deltaTone === 'good' && 'text-[var(--status-good)]',
                deltaTone === 'bad' && 'text-[var(--status-crit)]',
                deltaTone === 'neutral' && 'text-[var(--text-secondary)]',
              )}
            >
              {delta}
            </span>
          )}
          {deltaCaption && (
            <span
              className="min-w-0 flex-1 font-mono text-[10px] text-[var(--text-tertiary)] truncate"
              title={deltaCaption}
            >
              {deltaCaption}
            </span>
          )}
        </div>
      )}
    </div>
  );
}