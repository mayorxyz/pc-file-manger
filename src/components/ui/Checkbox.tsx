import { Check, Minus } from 'lucide-react';
import { cn } from '../../lib/cn';

export interface CheckboxProps {
  checked: boolean;
  indeterminate?: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  disabled?: boolean;
  className?: string;
}

export function Checkbox({ checked, indeterminate = false, onChange, label, disabled = false, className }: CheckboxProps) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={indeterminate ? 'mixed' : checked}
      aria-label={label}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        if (!disabled) onChange(!checked);
      }}
      className={cn(
        'inline-flex items-center justify-center w-4 h-4 rounded-[4px] border transition-colors duration-150 shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed',
        checked || indeterminate
          ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)] text-[var(--text-inverse)]'
          : 'bg-[var(--bg-surface)] border-[var(--border-strong)] hover:border-[var(--text-primary)]',
        className,
      )}
    >
      {indeterminate ? <Minus size={11} strokeWidth={2.5} /> : checked ? <Check size={11} strokeWidth={2.5} /> : null}
    </button>
  );
}
