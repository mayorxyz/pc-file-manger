import { cn } from '../../lib/cn';
import { useAnimatedProgress } from '../../lib/useAnimatedProgress';

export interface ProgressBarProps {
  value: number; // 0-100
  tone?: 'default' | 'good' | 'warn' | 'crit';
  segmented?: boolean;
  showMarkers?: boolean;
  className?: string;
  height?: 'sm' | 'md';
}

const TONE_CLASS: Record<NonNullable<ProgressBarProps['tone']>, string> = {
  default: 'bg-[var(--accent-primary)]',
  good: 'bg-[var(--series-good)]',
  warn: 'bg-[var(--series-warn)]',
  crit: 'bg-[var(--series-crit)]',
};

const TONE_COLOR: Record<NonNullable<ProgressBarProps['tone']>, string> = {
  default: 'var(--accent-primary)',
  good: 'var(--series-good)',
  warn: 'var(--series-warn)',
  crit: 'var(--series-crit)',
};

function SegmentedBar({
  value,
  color,
  showMarkers,
  className,
  height,
}: {
  value: number;
  color: string;
  showMarkers: boolean;
  className?: string;
  height: 'sm' | 'md';
}) {
  const blocks = 24;
  const display = useAnimatedProgress(value, blocks);

  return (
    <div className={cn('space-y-1', className)}>
      <div className={cn('flex items-center gap-[2px]', height === 'sm' ? 'h-1.5' : 'h-2.5')}>
        {Array.from({ length: blocks }).map((_, i) => {
          const fill = Math.min(1, Math.max(0, (display / 100) * blocks - i));
          return (
            <span
              key={i}
              className="relative flex-1 h-full overflow-hidden rounded-[1.5px] bg-[var(--bg-surface-active)]"
            >
              <span
                className="absolute inset-y-0 left-0"
                style={{ width: `${fill * 100}%`, background: color }}
              />
            </span>
          );
        })}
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

export function ProgressBar({
  value,
  tone = 'default',
  segmented = false,
  showMarkers = false,
  className,
  height = 'md',
}: ProgressBarProps) {
  const pct = Math.max(0, Math.min(100, value));

  if (segmented) {
    return (
      <SegmentedBar
        value={pct}
        color={TONE_COLOR[tone]}
        showMarkers={showMarkers}
        className={className}
        height={height}
      />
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
          className={cn('h-full rounded-full transition-all duration-200', TONE_CLASS[tone])}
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
