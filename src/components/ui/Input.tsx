import React from 'react';
import { cn } from '../../lib/cn';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  iconLeft?: React.ReactNode;
  rightSlot?: React.ReactNode;
  mono?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ iconLeft, rightSlot, mono = false, className, ...props }, ref) => {
    return (
      <div
        className={cn(
          'flex items-center gap-2 h-9 px-3 rounded-[var(--radius-control)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] focus-within:border-[var(--border-focus)] transition-colors duration-150',
          className,
        )}
      >
        {iconLeft && <span className="text-[var(--text-tertiary)] shrink-0 flex items-center">{iconLeft}</span>}
        <input
          ref={ref}
          className={cn(
            'w-full bg-transparent text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] outline-none border-none',
            mono && 'font-mono text-xs',
          )}
          {...props}
        />
        {rightSlot && <span className="shrink-0 flex items-center">{rightSlot}</span>}
      </div>
    );
  },
);
Input.displayName = 'Input';
