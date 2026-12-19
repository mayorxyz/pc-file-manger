import { cn } from '../../lib/cn';

export interface ProgressBarProps {
  value: number; // 0-100
  tone?: 'default' | 'good' | 'warn' | 'crit';
  segmented?: boolean;
  showMarkers?: boolean;
  className?: string;
  height?: 'sm' | 'md';
}

export function ProgressBar({
  value,
  tone = 'default',
  segmented = false,
  showMarkers = false,
  className,
  height = 'md',
}: ProgressBarProps) {
  const pct = Math.max(0, Math.min(100, value));
  const fillColor =
    tone === 'good'
      ? 'bg-[var(--series-good)]'
      : tone === 'warn'
        ? 'bg-[var(--series-warn)]'
        : tone === 'crit'
          ? 'bg-[var(--series-crit)]'
          : 'bg-[var(--accent-primary)]';

  if (segmented) {
    const blocks = 24;
    const active = Math.round((pct / 100) * blocks);
    return (
      <div className={cn('space-y-1', className)}>
        <div className={cn('flex items-center gap-[2px]', height === 'sm' ? 'h-1.5' : 'h-2.5')}>
          {Array.from({ length: blocks }).map((_, i) => (
            <span
              key={i}
              className={cn(
                'flex-1 h-full rounded-[1.5px]',
                i < active ? fillColor : 'bg-[var(--bg-surface-active)]',
              )}
            />
          ))}
        </div>
        {showMarkers && (
          <div className="flex justify-between font-mono text-[10px] text-[var(--text-tertiary)] tabular-nums">
            <span>0%</span>
            <span>50%</span>
            <span>100%</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={cn('space-y-1', className)}>
      <div
        className={cn(
          'w-full rounded-full bg-[var(--bg-surface-active)] overflow-hidden',
          height === 'sm' ? 'h-1.5' : 'h-2',
        )}
      >
        <div
          className={cn('h-full rounded-full transition-all duration-200', fillColor)}
          style={{ width: `${pct}%` }}
        />
      </div>
      {showMarkers && (
        <div className="flex justify-between font-mono text-[10px] text-[var(--text-tertiary)] tabular-nums">
          <span>0%</span>
          <span>50%</span>
          <span>100%</span>
        </div>
      )}
    </div>
  );
}
