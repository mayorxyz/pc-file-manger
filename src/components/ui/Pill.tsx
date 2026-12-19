import React from 'react';
import { cn } from '../../lib/cn';
import type { PillTone } from '../../types';

export interface PillProps {
  tone?: PillTone;
  children: React.ReactNode;
  className?: string;
  hideDot?: boolean;
}

export function Pill({ tone = 'idle', children, className, hideDot = false }: PillProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap shrink-0 border',
        tone === 'healthy' &&
          'bg-[var(--status-good-bg)] text-[var(--status-good)] border-[var(--status-good-border)]',
        tone === 'warning' &&
          'bg-[var(--status-warn-bg)] text-[var(--status-warn)] border-[var(--status-warn-border)]',
        tone === 'critical' &&
          'bg-[var(--status-crit-bg)] text-[var(--status-crit)] border-[var(--status-crit-border)]',
        tone === 'idle' &&
          'bg-[var(--status-idle-bg)] text-[var(--status-idle)] border-[var(--status-idle-border)]',
        tone === 'running' &&
          'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-strong)]',
        tone === 'neutral' &&
          'bg-[var(--bg-surface-subtle)] text-[var(--text-secondary)] border-[var(--border-hairline)]',
        className,
      )}
    >
      {!hideDot && (
        <span
          aria-hidden="true"
          className={cn(
            'w-1.5 h-1.5 rounded-full shrink-0',
            tone === 'healthy' && 'bg-[var(--status-good)]',
            tone === 'warning' && 'bg-[var(--status-warn)]',
            tone === 'critical' && 'bg-[var(--status-crit)]',
            tone === 'idle' && 'bg-[var(--status-idle)]',
            tone === 'running' && 'bg-[var(--text-primary)]',
            tone === 'neutral' && 'bg-[var(--text-tertiary)]',
          )}
        />
      )}
      {children}
    </span>
  );
}
