import React from 'react';
import { cn } from '../../lib/cn';

export interface KbdChipProps {
  children: React.ReactNode;
  inverted?: boolean;
  className?: string;
}

export function KbdChip({ children, inverted = false, className }: KbdChipProps) {
  return (
    <kbd
      className={cn(
        'inline-flex items-center justify-center rounded-[5px] px-1.5 py-0.5 font-mono text-[10px] font-medium leading-none tracking-tight whitespace-nowrap shrink-0',
        inverted
          ? 'bg-white/15 text-[var(--text-inverse)] border border-white/20 dark:bg-black/15 dark:border-black/20'
          : 'bg-[var(--bg-surface-hover)] text-[var(--text-secondary)] border border-[var(--border-hairline)]',
        className,
      )}
    >
      {children}
    </kbd>
  );
}
