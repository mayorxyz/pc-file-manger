import { cn } from '../../lib/cn';

export interface StatTileProps {
  label: string;
  value: string;
  sublabel?: string;
  delta?: string;
  deltaTone?: 'good' | 'bad' | 'neutral';
  deltaCaption?: string;
  className?: string;
}

export function StatTile({
  label,
  value,
  sublabel,
  delta,
  deltaTone = 'neutral',
  deltaCaption,
  className,
}: StatTileProps) {
  return (
    <div
      className={cn(
        'bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-[var(--radius-card)] p-5 flex flex-col justify-between min-h-[126px]',
        className,
      )}
    >
      <div className="font-mono-label truncate">{label}</div>
      <div className="mt-2.5 flex items-baseline gap-2 flex-wrap">
        <span className="text-[32px] leading-none font-medium tracking-[-0.03em] text-[var(--text-primary)] tabular-nums">
          {value}
        </span>
        {sublabel && (
          <span className="text-[13px] text-[var(--text-secondary)] tabular-nums">{sublabel}</span>
        )}
      </div>
      {(delta || deltaCaption) && (
        <div className="mt-2.5 flex items-center gap-1.5 text-xs">
          {delta && (
            <span
              className={cn(
                'font-mono font-medium tabular-nums',
                deltaTone === 'good' && 'text-[var(--status-good)]',
                deltaTone === 'bad' && 'text-[var(--status-crit)]',
                deltaTone === 'neutral' && 'text-[var(--text-secondary)]',
              )}
            >
              {delta}
            </span>
          )}
          {deltaCaption && (
            <span className="font-mono text-[11px] text-[var(--text-tertiary)]">{deltaCaption}</span>
          )}
        </div>
      )}
    </div>
  );
}
