import React from 'react';
import { cn } from '../../lib/cn';

export interface UsageSegment {
  label: string;
  value: number;
  color: string;
}

export interface UsageBarProps {
  segments: UsageSegment[];
  total: number;
  showLegend?: boolean;
  height?: 'sm' | 'md';
  formatValue?: (v: number) => string;
  className?: string;
}

export function UsageBar({
  segments,
  total,
  showLegend = true,
  height = 'md',
  formatValue,
  className,
}: UsageBarProps) {
  const safeTotal = Math.max(total, segments.reduce((a, b) => a + b.value, 0), 1);

  return (
    <div className={cn('space-y-2.5', className)}>
      <div
        className={cn(
          'w-full flex overflow-hidden rounded-[4px] bg-[var(--bg-surface-active)] gap-[2px]',
          height === 'sm' ? 'h-2' : 'h-3',
        )}
      >
        {segments.map((seg) => {
          const pct = (seg.value / safeTotal) * 100;
          if (pct <= 0) return null;
          return (
            <div
              key={seg.label}
              title={`${seg.label}: ${formatValue ? formatValue(seg.value) : seg.value}`}
              style={{ width: `${pct}%`, backgroundColor: seg.color }}
              className="h-full transition-all duration-200"
            />
          );
        })}
      </div>
      {showLegend && (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs">
          {segments.map((seg) => (
            <div key={seg.label} className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-[2px] shrink-0" style={{ backgroundColor: seg.color }} />
              <span className="text-[var(--text-secondary)]">{seg.label}</span>
              {formatValue && (
                <span className="font-mono text-[var(--text-primary)] tabular-nums">
                  {formatValue(seg.value)}
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function KeyValueList({
  items,
  columns = 1,
  className,
}: {
  items: { key: string; value: React.ReactNode; mono?: boolean }[];
  columns?: 1 | 2;
  className?: string;
}) {
  return (
    <dl
      className={cn(
        columns === 2 ? 'grid grid-cols-1 md:grid-cols-2 gap-x-8' : 'divide-y divide-[var(--border-hairline)]',
        className,
      )}
    >
      {items.map((item) => (
        <div
          key={item.key}
          className={cn(
            'flex items-center justify-between gap-4 py-2.5 text-[13px]',
            columns === 2 && 'border-b border-[var(--border-hairline)]',
          )}
        >
          <dt className="text-[var(--text-secondary)] shrink-0">{item.key}</dt>
          <dd
            className={cn(
              'text-right text-[var(--text-primary)] truncate',
              item.mono && 'font-mono text-xs tabular-nums',
            )}
          >
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
