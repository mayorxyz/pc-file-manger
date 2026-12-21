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
        'inline-flex items-center gap-1.5 text-[11px] font-medium whitespace-nowrap shrink-0',
        tone === 'healthy' && 'text-[var(--status-good)]',
        tone === 'warning' && 'text-[var(--status-warn)]',
        tone === 'critical' && 'text-[var(--status-crit)]',
        tone === 'idle' && 'text-[var(--text-tertiary)]',
        tone === 'running' && 'text-[var(--text-primary)]',
        tone === 'neutral' && 'text-[var(--text-secondary)]',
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
