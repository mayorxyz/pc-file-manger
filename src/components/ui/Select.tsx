import React from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../lib/cn';

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, className, children, ...props }, ref) => {
    return (
      <div className="relative inline-flex items-center">
        {label && <span className="sr-only">{label}</span>}
        <select
          ref={ref}
          className={cn(
            'appearance-none h-9 pl-3 pr-8 rounded-[var(--radius-control)] text-[13px] bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] transition-colors duration-150 cursor-pointer',
            className,
          )}
          {...props}
        >
          {children}
        </select>
        <ChevronDown
          size={14}
          className="pointer-events-none absolute right-2.5 text-[var(--text-tertiary)]"
          aria-hidden="true"
        />
      </div>
    );
  },
);
Select.displayName = 'Select';
