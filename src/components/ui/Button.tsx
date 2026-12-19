import React from 'react';
import { cn } from '../../lib/cn';
import { KbdChip } from './KbdChip';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  shortcut?: string;
  iconLeft?: React.ReactNode;
  iconRight?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'secondary', size = 'md', shortcut, iconLeft, iconRight, className, children, type = 'button', ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          'inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 font-medium transition-colors duration-150 ease-out cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
          'rounded-[var(--radius-control)]',
          size === 'sm' && 'h-8 px-3 text-xs',
          size === 'md' && 'h-9 px-3.5 text-[13px]',
          size === 'lg' && 'h-10 px-4 text-sm',
          variant === 'primary' &&
            'bg-[var(--accent-primary)] text-[var(--text-inverse)] hover:bg-[var(--accent-primary-hover)]',
          variant === 'secondary' &&
            'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-hairline)] hover:bg-[var(--bg-surface-hover)] hover:border-[var(--border-strong)]',
          variant === 'ghost' &&
            'bg-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]',
          variant === 'danger' &&
            'bg-[var(--bg-surface)] text-[var(--status-crit)] border border-[var(--border-hairline)] hover:border-[var(--status-crit-border)] hover:bg-[var(--status-crit-bg)]',
          className,
        )}
        {...props}
      >
        {iconLeft && <span className="shrink-0 flex items-center">{iconLeft}</span>}
        <span>{children}</span>
        {iconRight && <span className="shrink-0 flex items-center">{iconRight}</span>}
        {shortcut && (
          <KbdChip inverted={variant === 'primary'} className="ml-0.5">
            {shortcut}
          </KbdChip>
        )}
      </button>
    );
  },
);
Button.displayName = 'Button';
