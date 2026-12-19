import React from 'react';
import { cn } from '../../lib/cn';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  padding?: 'none' | 'sm' | 'md' | 'lg';
  interactive?: boolean;
}

export function Card({ padding = 'md', interactive = false, className, children, ...props }: CardProps) {
  return (
    <div
      className={cn(
        'bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-[var(--radius-card)]',
        padding === 'sm' && 'p-3.5',
        padding === 'md' && 'p-5',
        padding === 'lg' && 'p-6',
        interactive &&
          'transition-colors duration-150 ease-out hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-subtle)] cursor-pointer',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
