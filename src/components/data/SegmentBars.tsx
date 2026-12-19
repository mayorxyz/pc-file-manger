import { useState } from 'react';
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
  className?: string;
}

export function SegmentBars({
  data,
  maxVal,
  unit = 'GB',
  height = 176,
  blockRows = 16,
  className,
}: SegmentBarsProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const peak = maxVal ?? Math.max(...data.map((d) => d.total), 1) * 1.08;

  const hovered = hoveredIdx !== null ? data[hoveredIdx] : null;

  return (
    <div className={cn('relative select-none', className)}>
      <div className="flex items-end gap-[4px] w-full" style={{ height }}>
        {data.map((day, idx) => {
          const isHovered = hoveredIdx === idx;
          const totalBlocks = Math.max(1, Math.round((day.total / peak) * blockRows));
          const blocks: string[] = [];
          let remaining = totalBlocks;

          day.segments.forEach((seg, sIdx) => {
            const share = day.total > 0 ? seg.value / day.total : 0;
            const count =
              sIdx === day.segments.length - 1
                ? Math.max(0, remaining)
                : Math.min(remaining, Math.round(share * totalBlocks));
            for (let k = 0; k < count; k++) blocks.push(seg.color);
            remaining -= count;
          });

          return (
            <div
              key={`${day.label}-${idx}`}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="flex-1 h-full flex flex-col justify-end gap-[2px] cursor-pointer group"
            >
              {Array.from({ length: blockRows }).map((_, rIdx) => {
                const blockIndexFromBottom = blockRows - 1 - rIdx;
                const color = blocks[blockIndexFromBottom];
                return (
                  <span
                    key={rIdx}
                    className={cn(
                      'w-full flex-1 rounded-[1.5px] transition-opacity duration-100',
                      color ? '' : 'bg-[var(--bg-surface-hover)] opacity-45',
                      hoveredIdx !== null && !isHovered && color && 'opacity-40',
                    )}
                    style={color ? { backgroundColor: color } : undefined}
                  />
                );
              })}
            </div>
          );
        })}
      </div>

      {/* X-axis ticks */}
      <div className="flex justify-between mt-2 font-mono text-[10px] text-[var(--text-tertiary)] tabular-nums">
        <span>{data[0]?.label}</span>
        <span>{data[Math.floor(data.length / 2)]?.label}</span>
        <span>{data[data.length - 1]?.label}</span>
      </div>

      {/* Floating tooltip */}
      {hovered && hoveredIdx !== null && (
        <div
          className="pointer-events-none absolute top-0 z-20 px-3 py-2 rounded-[var(--radius-control)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] min-w-[164px]"
          style={{
            boxShadow: 'var(--shadow-popover)',
            left: hoveredIdx > data.length * 0.65 ? 'auto' : `${Math.min(72, (hoveredIdx / data.length) * 100)}%`,
            right: hoveredIdx > data.length * 0.65 ? `${Math.min(72, ((data.length - hoveredIdx) / data.length) * 100)}%` : 'auto',
          }}
        >
          <div className="flex items-center justify-between gap-3 pb-1 mb-1 border-b border-[var(--border-hairline)]">
            <span className="font-mono text-[11px] text-[var(--text-secondary)]">{hovered.label}</span>
            <span className="font-mono text-[11px] font-medium text-[var(--text-primary)] tabular-nums">
              {hovered.total.toFixed(1)} {unit}
            </span>
          </div>
          <div className="space-y-0.5">
            {hovered.segments.map((seg) => (
              <div key={seg.key} className="flex items-center justify-between gap-3 text-[11px]">
                <span className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                  <span className="w-2 h-2 rounded-[2px] shrink-0" style={{ backgroundColor: seg.color }} />
                  {seg.label}
                </span>
                <span className="font-mono text-[var(--text-primary)] tabular-nums">
                  {seg.value.toFixed(1)} {unit}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
