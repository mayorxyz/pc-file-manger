import React, { useMemo, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '../../lib/cn';
import type { FolderSummary } from '../../types';
import { formatBytes } from '../../lib/format';

export interface NavCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  summary?: string;
  to: string;
}

export function NavCard({ icon, title, description, summary, to }: NavCardProps) {
  return (
    <Link
      to={to}
      className="group flex items-center justify-between gap-4 p-4 rounded-[var(--radius-card)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-subtle)] transition-colors duration-150"
    >
      <div className="flex items-start gap-3.5 min-w-0">
        <div className="w-9 h-9 rounded-[var(--radius-control)] bg-[var(--bg-surface-hover)] border border-[var(--border-hairline)] flex items-center justify-center text-[var(--text-primary)] shrink-0">
          {icon}
        </div>
        <div className="min-w-0">
          <div className="text-[14px] font-semibold text-[var(--text-primary)] truncate">{title}</div>
          <div className="text-[12px] text-[var(--text-secondary)] mt-0.5 line-clamp-1">{description}</div>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {summary && (
          <span className="font-mono text-[11px] text-[var(--text-secondary)] tabular-nums whitespace-nowrap hidden sm:inline">
            {summary}
          </span>
        )}
        <ChevronRight
          size={16}
          className="text-[var(--text-tertiary)] group-hover:text-[var(--text-primary)] transition-colors"
        />
      </div>
    </Link>
  );
}

/* Custom squarified-style Treemap with click-to-zoom */
export function Treemap({
  root,
  onSelect,
}: {
  root: FolderSummary;
  onSelect?: (node: FolderSummary) => void;
}) {
  const [stack, setStack] = useState<FolderSummary[]>([root]);
  const current = stack[stack.length - 1];
  const children = useMemo(
    () => (current.children && current.children.length > 0 ? [...current.children].sort((a, b) => b.sizeBytes - a.sizeBytes) : [current]),
    [current],
  );
  const total = useMemo(() => children.reduce((a, b) => a + b.sizeBytes, 0) || 1, [children]);

  const shades = [
    'var(--series-1)',
    'var(--series-2)',
    '#4A4A46',
    '#83837D',
    '#9D9D96',
    'var(--series-3)',
  ];

  // Partition into 2 balanced rows for crisp rectangular layout
  const layoutRows = useMemo(() => {
    const rows: FolderSummary[][] = [];
    let row: FolderSummary[] = [];
    let rowSum = 0;
    const target = total * 0.5;
    children.forEach((item, idx) => {
      row.push(item);
      rowSum += item.sizeBytes;
      if (rowSum >= target && rows.length === 0 && idx < children.length - 1) {
        rows.push(row);
        row = [];
        rowSum = 0;
      }
    });
    if (row.length > 0) rows.push(row);
    return rows;
  }, [children, total]);

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-1.5 text-xs font-mono text-[var(--text-secondary)] flex-wrap">
        {stack.map((node, i) => (
          <React.Fragment key={node.id}>
            {i > 0 && <ChevronRight size={12} className="text-[var(--text-tertiary)]" />}
            <button
              type="button"
              onClick={() => setStack((s) => s.slice(0, i + 1))}
              className={cn(
                'hover:text-[var(--text-primary)] cursor-pointer',
                i === stack.length - 1 && 'text-[var(--text-primary)] font-medium',
              )}
            >
              {node.name}
            </button>
          </React.Fragment>
        ))}
      </div>

      <div className="w-full h-[360px] flex flex-col gap-1.5 p-1.5 rounded-[var(--radius-card)] bg-[var(--bg-surface-subtle)] border border-[var(--border-hairline)]">
        {layoutRows.map((row, rIdx) => {
          const rowTotal = row.reduce((a, b) => a + b.sizeBytes, 0);
          return (
            <div
              key={rIdx}
              className="flex gap-1.5 min-h-0"
              style={{ flex: Math.max(0.25, rowTotal / total) }}
            >
              {row.map((node, cIdx) => {
                const bg = shades[(rIdx * 3 + cIdx) % shades.length];
                const hasKids = node.children && node.children.length > 0;
                const pct = ((node.sizeBytes / total) * 100).toFixed(1);
                return (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => {
                      onSelect?.(node);
                      if (hasKids) setStack((s) => [...s, node]);
                    }}
                    style={{ flex: Math.max(0.12, node.sizeBytes / rowTotal), backgroundColor: bg }}
                    className="h-full min-w-[68px] p-3 rounded-[6px] text-left flex flex-col justify-between text-white dark:text-[#141414] hover:opacity-90 transition-opacity cursor-pointer overflow-hidden"
                  >
                    <div className="font-medium text-xs truncate w-full">{node.name}</div>
                    <div>
                      <div className="font-mono text-xs tabular-nums opacity-95">
                        {formatBytes(node.sizeBytes)}
                      </div>
                      <div className="font-mono text-[10px] opacity-75 tabular-nums">
                        {pct}%{hasKids ? ' · zoom' : ''}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
