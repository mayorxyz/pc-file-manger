import React, { useMemo, useRef, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { ArrowUpDown, ChevronRight, ChevronDown } from 'lucide-react';
import { cn } from '../../lib/cn';
import type { FolderSummary } from '../../types';
import { formatBytes } from '../../lib/format';
import { ProgressBar } from '../ui/ProgressBar';

export interface ColumnDef<T> {
  id: string;
  header: string;
  align?: 'left' | 'right';
  width?: string;
  sortValue?: (row: T) => string | number;
  cell: (row: T) => React.ReactNode;
}

export interface DataTableProps<T> {
  rows: T[];
  columns: ColumnDef<T>[];
  getRowId: (row: T) => string;
  onRowClick?: (row: T) => void;
  virtualized?: boolean;
  height?: number;
  className?: string;
  selectedId?: string | null;
}

export function DataTable<T>({
  rows,
  columns,
  getRowId,
  onRowClick,
  virtualized = false,
  height = 460,
  className,
  selectedId,
}: DataTableProps<T>) {
  const [sortCol, setSortCol] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const parentRef = useRef<HTMLDivElement>(null);

  const sortedRows = useMemo(() => {
    if (!sortCol) return rows;
    const col = columns.find((c) => c.id === sortCol);
    if (!col?.sortValue) return rows;
    const fn = col.sortValue;
    return [...rows].sort((a, b) => {
      const va = fn(a);
      const vb = fn(b);
      if (typeof va === 'number' && typeof vb === 'number') {
        return sortDir === 'asc' ? va - vb : vb - va;
      }
      return sortDir === 'asc'
        ? String(va).localeCompare(String(vb))
        : String(vb).localeCompare(String(va));
    });
  }, [rows, columns, sortCol, sortDir]);

  const toggleSort = (colId: string) => {
    if (sortCol === colId) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortCol(colId);
      setSortDir('desc');
    }
  };

  const virtualizer = useVirtualizer({
    count: virtualized ? sortedRows.length : 0,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 44,
    overscan: 12,
  });

  if (virtualized) {
    return (
      <div
        className={cn(
          'rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden',
          className,
        )}
      >
        <div
          className="grid items-center px-4 h-10 bg-[var(--bg-surface-subtle)] border-b border-[var(--border-hairline)] font-mono-label"
          style={{ gridTemplateColumns: columns.map((c) => c.width ?? '1fr').join(' ') }}
        >
          {columns.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => c.sortValue && toggleSort(c.id)}
              className={cn(
                'inline-flex items-center gap-1 truncate',
                c.align === 'right' && 'justify-end',
                c.sortValue ? 'cursor-pointer hover:text-[var(--text-primary)]' : 'cursor-default',
              )}
            >
              <span>{c.header}</span>
              {c.sortValue && <ArrowUpDown size={11} className="shrink-0 opacity-60" />}
            </button>
          ))}
        </div>
        <div ref={parentRef} style={{ height }} className="overflow-auto relative">
          <div style={{ height: virtualizer.getTotalSize(), position: 'relative', width: '100%' }}>
            {virtualizer.getVirtualItems().map((vRow) => {
              const row = sortedRows[vRow.index];
              const id = getRowId(row);
              return (
                <div
                  key={id}
                  onClick={() => onRowClick?.(row)}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: vRow.size,
                    transform: `translateY(${vRow.start}px)`,
                    gridTemplateColumns: columns.map((c) => c.width ?? '1fr').join(' '),
                  }}
                  className={cn(
                    'grid items-center px-4 border-b border-[var(--border-hairline)] text-[13px] transition-colors',
                    onRowClick && 'cursor-pointer hover:bg-[var(--bg-surface-hover)]',
                    selectedId === id && 'bg-[var(--bg-surface-active)]',
                  )}
                >
                  {columns.map((c) => (
                    <div key={c.id} className={cn('truncate pr-2', c.align === 'right' && 'text-right pr-0 tabular-nums')}>
                      {c.cell(row)}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-x-auto',
        className,
      )}
    >
      <table className="w-full border-collapse text-[13px]">
        <thead>
          <tr className="bg-[var(--bg-surface-subtle)] border-b border-[var(--border-hairline)] h-10">
            {columns.map((c) => (
              <th
                key={c.id}
                style={{ width: c.width }}
                className={cn(
                  'px-4 font-mono-label font-medium whitespace-nowrap',
                  c.align === 'right' ? 'text-right' : 'text-left',
                )}
              >
                {c.sortValue ? (
                  <button
                    type="button"
                    onClick={() => toggleSort(c.id)}
                    className={cn(
                      'inline-flex items-center gap-1 cursor-pointer hover:text-[var(--text-primary)]',
                      c.align === 'right' && 'flex-row-reverse',
                    )}
                  >
                    <span>{c.header}</span>
                    <ArrowUpDown size={11} className="opacity-60" />
                  </button>
                ) : (
                  c.header
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sortedRows.map((row) => {
            const id = getRowId(row);
            return (
              <tr
                key={id}
                onClick={() => onRowClick?.(row)}
                style={{ height: 'var(--row-height)' }}
                className={cn(
                  'border-b border-[var(--border-hairline)] last:border-b-0 transition-colors',
                  onRowClick && 'cursor-pointer hover:bg-[var(--bg-surface-hover)]',
                  selectedId === id && 'bg-[var(--bg-surface-active)]',
                )}
              >
                {columns.map((c) => (
                  <td
                    key={c.id}
                    className={cn('px-4 align-middle', c.align === 'right' && 'text-right tabular-nums')}
                  >
                    {c.cell(row)}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/* TreeTable for Storage Analyzer */
export function TreeTable({
  root,
  onSelect,
  selectedId,
}: {
  root: FolderSummary;
  onSelect?: (node: FolderSummary) => void;
  selectedId?: string | null;
}) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({ [root.id]: true });

  const renderNode = (node: FolderSummary, depth: number): React.ReactNode => {
    const hasKids = !!(node.children && node.children.length > 0);
    const isOpen = !!expanded[node.id];
    return (
      <React.Fragment key={node.id}>
        <tr
          onClick={() => onSelect?.(node)}
          style={{ height: 'var(--row-height)' }}
          className={cn(
            'border-b border-[var(--border-hairline)] cursor-pointer transition-colors hover:bg-[var(--bg-surface-hover)]',
            selectedId === node.id && 'bg-[var(--bg-surface-active)]',
          )}
        >
          <td className="px-4">
            <div className="flex items-center gap-1.5" style={{ paddingLeft: depth * 18 }}>
              {hasKids ? (
                <button
                  type="button"
                  aria-label={isOpen ? 'Collapse folder' : 'Expand folder'}
                  onClick={(e) => {
                    e.stopPropagation();
                    setExpanded((s) => ({ ...s, [node.id]: !s[node.id] }));
                  }}
                  className="p-0.5 rounded hover:bg-[var(--bg-surface-active)] text-[var(--text-secondary)] cursor-pointer"
                >
                  {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                </button>
              ) : (
                <span className="w-5 inline-block" />
              )}
              <span className="font-medium text-[var(--text-primary)] truncate">{node.name}</span>
              <span className="font-mono text-[11px] text-[var(--text-tertiary)] hidden xl:inline truncate ml-2">
                {node.path}
              </span>
            </div>
          </td>
          <td className="px-4 w-44">
            <ProgressBar value={node.percentOfParent} height="sm" />
          </td>
          <td className="px-4 text-right font-mono text-xs tabular-nums text-[var(--text-secondary)] w-20">
            {node.percentOfParent}%
          </td>
          <td className="px-4 text-right font-mono text-xs tabular-nums text-[var(--text-primary)] w-28">
            {formatBytes(node.sizeBytes)}
          </td>
          <td className="px-4 text-right font-mono text-xs tabular-nums text-[var(--text-secondary)] w-24">
            {node.itemCount.toLocaleString()}
          </td>
        </tr>
        {hasKids && isOpen && node.children!.map((c) => renderNode(c, depth + 1))}
      </React.Fragment>
    );
  };

  return (
    <div className="rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-x-auto">
      <table className="w-full border-collapse text-[13px]">
        <thead>
          <tr className="bg-[var(--bg-surface-subtle)] border-b border-[var(--border-hairline)] h-10">
            <th className="px-4 text-left font-mono-label">Folder</th>
            <th className="px-4 text-left font-mono-label w-44">Share</th>
            <th className="px-4 text-right font-mono-label w-20">%</th>
            <th className="px-4 text-right font-mono-label w-28">Size</th>
            <th className="px-4 text-right font-mono-label w-24">Items</th>
          </tr>
        </thead>
        <tbody>{renderNode(root, 0)}</tbody>
      </table>
    </div>
  );
}
