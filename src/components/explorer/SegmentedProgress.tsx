import { useAnimatedProgress } from '../../lib/useAnimatedProgress';

interface SegmentedProgressProps {
  /** Progress value from 0 to 100. */
  value: number;
  segments?: number;
  tone?: 'default' | 'good' | 'warn' | 'crit';
  /** Glow on the square currently filling */
  active?: boolean;
}

const COLOR = {
  default: 'var(--accent-primary)',
  good: 'var(--status-good, #3FB67A)',
  warn: 'var(--status-warn, #E0A33A)',
  crit: 'var(--status-crit)',
} as const;

/**
 * A row of small segments that fill from left to right.
 * The value animates continuously so segments fill one after another in order
 * instead of jumping all at once.
 */
export function SegmentedProgress({
  value,
  segments = 40,
  tone = 'default',
  active = false,
}: SegmentedProgressProps) {
  const color = COLOR[tone];
  const pct = Math.min(100, Math.max(0, value));
  const segmentCount = Math.max(1, Math.floor(segments));
  const display = useAnimatedProgress(pct, segmentCount);

  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      className="grid gap-[3px]"
      style={{ gridTemplateColumns: `repeat(${segmentCount}, minmax(0, 1fr))` }}
    >
      {Array.from({ length: segmentCount }, (_, i) => {
        const fill = Math.min(1, Math.max(0, (display / 100) * segmentCount - i));
        const filling = active && fill > 0 && fill < 1;

        return (
          <span
            key={i}
            className="relative block aspect-square overflow-hidden rounded-[3px] bg-[var(--bg-surface-active)]"
          >
            <span
              className="absolute inset-y-0 left-0"
              style={{
                width: `${fill * 100}%`,
                background: color,
                boxShadow: filling ? `0 0 10px ${color}` : undefined,
              }}
            />
          </span>
        );
      })}
    </div>
  );
}
