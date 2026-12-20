import { useEffect, useState } from 'react';
import { cn } from '../../lib/cn';

export interface SegmentBarDay {
  label: string;
  segments: { key: string; value: number; color: string; label: string }[];
  total: number;
}

export interface SegmentBarsProps {
  data: SegmentBarDay[];
  maxVal?: number;
  unit?: string;
  height?: number;
  blockRows?: number;
  /** Dots per column row (2 matches the reference double-dot columns) */
  dotCols?: number;
  /** Optional group label per bar for clustered x-axis ticks (e.g. "Nov 15") */
  getGroupLabel?: (day: SegmentBarDay, index: number) => string | undefined;
  /** Animate rows rising in on mount/data change */
  animate?: boolean;
  /** Render a compact, axis-free bar series for inline trend indicators */
  compact?: boolean;
  /** Decimal places for tooltip values (default 1) */
  decimals?: number;
  /** Optional index range [start, end] (inclusive) to highlight while dimming other bars */
  highlightedRange?: [number, number] | null;
  /** Optional horizontal gap override for denser bar series */
  barGapClassName?: string;
  className?: string;
}

export function SegmentBars({
  data,
  maxVal,
  unit = 'GB',
  height = 176,
  blockRows = 28,
  dotCols = 2,
  getGroupLabel,
  animate = true,
  compact = false,
  decimals = 1,
  highlightedRange = null,
  barGapClassName,
  className,
}: SegmentBarsProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [mounted, setMounted] = useState(!animate);

  useEffect(() => {
    if (!animate) {
      setMounted(true);
      return;
    }
    setMounted(false);
    const raf = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(raf);
  }, [data, animate]);

  const peak = maxVal ?? Math.max(...data.map((d) => d.total), 1) * 1.08;
  const hovered = hoveredIdx !== null ? data[hoveredIdx] : null;
  // Derive block size from the container height so bars always fit their slot,
  // regardless of how many bars share the row (e.g. 7-day view vs 30-day view).
  const rowGap = compact ? 1 : 2;
  const reservedHeight = compact ? 1 : 2; // padding-bottom (and border-bottom in non-compact)
  const rowHeight = Math.max(1, (height - reservedHeight - (blockRows - 1) * rowGap) / blockRows);
  const dotGap = 1.5;
  const dotRowWidth = dotCols * rowHeight + (dotCols - 1) * dotGap;

  // Build grouped axis ticks if getGroupLabel is supplied; otherwise fall back to 3 summary ticks
  const groupTicks: { label: string; index: number }[] = [];
  if (getGroupLabel) {
    data.forEach((day, idx) => {
      const group = getGroupLabel(day, idx);
      if (!group) return;
      const prev = groupTicks[groupTicks.length - 1];
      if (!prev || prev.label !== group) {
        groupTicks.push({ label: group, index: idx });
      }
    });
  }

  return (
    <div className={cn('relative select-none', className)}>
      {/* Matrix bars + baseline */}
      <div
        className={cn(
          'flex items-end w-full pb-[1px]',
          compact
            ? 'gap-px'
            : cn(barGapClassName ?? 'gap-[6px] sm:gap-[8px]', 'border-b border-[var(--border-hairline)]'),
        )}
        style={{ height }}
      >
        {data.map((day, idx) => {
          const isHovered = hoveredIdx === idx;
          const inHighlight =
            highlightedRange === null || (idx >= highlightedRange[0] && idx <= highlightedRange[1]);
          const totalRows =
            day.total > 0
              ? Math.max(1, Math.min(blockRows, Math.round((day.total / peak) * blockRows)))
              : 0;

          const rowColors: string[] = [];
          let remaining = totalRows;

          day.segments.forEach((seg, sIdx) => {
            const share = day.total > 0 ? seg.value / day.total : 0;
            const count =
              sIdx === day.segments.length - 1
                ? Math.max(0, remaining)
                : Math.min(remaining, Math.round(share * totalRows));
            for (let k = 0; k < count; k++) rowColors.push(seg.color);
            remaining -= count;
          });

          return (
            <div
              key={`${day.label}-${idx}`}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className={cn(
                'flex-1 min-w-0 h-full flex flex-col items-center justify-end cursor-pointer',
                compact ? 'gap-px' : 'gap-[2px]',
              )}
            >
              {Array.from({ length: totalRows }).map((_, rIdxFromBottom) => {
                const color = rowColors[rIdxFromBottom] ?? 'var(--text-primary)';
                const visible = mounted;

                return (
                  <div
                    key={rIdxFromBottom}
                    className={cn('grid', compact ? 'w-full gap-0' : 'gap-[1.5px]')}
                    style={{
                      gridTemplateColumns: `repeat(${dotCols}, minmax(0, 1fr))`,
                      width: compact ? '100%' : dotRowWidth,
                      maxWidth: '100%',
                      height: rowHeight,
                      opacity: visible
                        ? !inHighlight
                          ? 0.25
                          : hoveredIdx !== null && !isHovered
                            ? 0.35
                            : 1
                        : 0,
                      transform: visible ? 'translateY(0)' : 'translateY(6px)',
                      transition: `opacity 220ms ease ${rIdxFromBottom * 10}ms, transform 320ms cubic-bezier(0.22, 1, 0.36, 1) ${rIdxFromBottom * 10}ms`,
                    }}
                  >
                    {Array.from({ length: dotCols }).map((__, cIdx) => (
                      <span
                        key={cIdx}
                        className={cn(
                          'w-full rounded-[1px]',
                          compact ? 'h-full' : 'aspect-square',
                        )}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* X-axis ticks */}
      {!compact && groupTicks.length > 0 ? (
        <div className="relative h-7 mt-1 font-mono text-[11px] text-[var(--text-tertiary)] tabular-nums">
          {groupTicks.map((tick, i) => {
            const nextIdx = groupTicks[i + 1]?.index ?? data.length;
            const centerIdx = (tick.index + nextIdx - 1) / 2;
            const leftPct = ((centerIdx + 0.5) / Math.max(data.length, 1)) * 100;
            const tickLeftPct = (tick.index / Math.max(data.length, 1)) * 100;

            return (
              <div key={`${tick.label}-${tick.index}`}>
                {i > 0 && (
                  <span
                    className="absolute -top-1 w-[1px] h-1.5 bg-[var(--border-strong)]"
                    style={{ left: `${tickLeftPct}%` }}
                  />
                )}
                <span
                  className="absolute top-2 -translate-x-1/2 whitespace-nowrap"
                  style={{ left: `${leftPct}%` }}
                >
                  {tick.label}
                </span>
              </div>
            );
          })}
        </div>
      ) : !compact ? (
        <div className="flex justify-between mt-2 font-mono text-[10px] text-[var(--text-tertiary)] tabular-nums">
          <span>{data[0]?.label}</span>
          <span>{data[Math.floor(data.length / 2)]?.label}</span>
          <span>{data[data.length - 1]?.label}</span>
        </div>
      ) : null}

      {/* Floating tooltip */}
      {!compact && hovered && hoveredIdx !== null && (
        <div
          className="pointer-events-none absolute top-0 z-20 px-3 py-2 rounded-[var(--radius-control)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] min-w-[164px]"
          style={{
            boxShadow: 'var(--shadow-popover)',
            left:
              hoveredIdx > data.length * 0.65
                ? 'auto'
                : `${Math.min(72, (hoveredIdx / data.length) * 100)}%`,
            right:
              hoveredIdx > data.length * 0.65
                ? `${Math.min(72, ((data.length - hoveredIdx) / data.length) * 100)}%`
                : 'auto',
          }}
        >
          <div className="flex items-center justify-between gap-3 pb-1 mb-1 border-b border-[var(--border-hairline)]">
            <span className="font-mono text-[11px] text-[var(--text-secondary)]">
              {hovered.label}
            </span>
            <span className="font-mono text-[11px] font-medium text-[var(--text-primary)] tabular-nums">
              {hovered.total.toFixed(decimals)}{unit === '%' ? '%' : ` ${unit}`}
            </span>
          </div>
          <div className="space-y-0.5">
            {hovered.segments.map((seg) => (
              <div
                key={seg.key}
                className="flex items-center justify-between gap-3 text-[11px]"
              >
                <span className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                  <span
                    className="w-2 h-2 rounded-[1px] shrink-0"
                    style={{ backgroundColor: seg.color }}
                  />
                  {seg.label}
                </span>
                <span className="font-mono text-[11px] text-[var(--text-primary)] tabular-nums">
                  {seg.value.toFixed(decimals)}{unit === '%' ? '%' : ` ${unit}`}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}