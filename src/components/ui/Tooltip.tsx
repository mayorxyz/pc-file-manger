import React, { useState } from 'react';
import { cn } from '../../lib/cn';

export interface TooltipProps {
  content: string;
  children: React.ReactNode;
  side?: 'top' | 'bottom';
  className?: string;
}

export function Tooltip({ content, children, side = 'top', className }: TooltipProps) {
  const [visible, setVisible] = useState(false);

  return (
    <span
      className={cn('relative inline-flex items-center', className)}
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
    >
      {children}
      {visible && (
        <span
          role="tooltip"
          className={cn(
            'pointer-events-none absolute left-1/2 -translate-x-1/2 z-50 px-2 py-1 rounded-[6px] text-[11px] font-medium whitespace-nowrap bg-[var(--text-primary)] text-[var(--text-inverse)]',
            side === 'top' ? 'bottom-full mb-1.5' : 'top-full mt-1.5',
          )}
          style={{ boxShadow: 'var(--shadow-popover)' }}
        >
          {content}
        </span>
      )}
    </span>
  );
}
