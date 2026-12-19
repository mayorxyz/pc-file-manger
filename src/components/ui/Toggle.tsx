import { cn } from '../../lib/cn';

export interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  disabled?: boolean;
  size?: 'sm' | 'md';
}

export function Toggle({ checked, onChange, label, disabled = false, size = 'md' }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => !disabled && onChange(!checked)}
      className={cn(
        'relative inline-flex items-center shrink-0 rounded-full transition-colors duration-150 ease-out cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed border',
        size === 'sm' ? 'w-8 h-4.5 p-0.5' : 'w-10 h-5.5 p-0.5',
        checked
          ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)]'
          : 'bg-[var(--bg-surface-active)] border-[var(--border-strong)]',
      )}
    >
      <span
        className={cn(
          'block rounded-full transition-transform duration-150 ease-out',
          size === 'sm' ? 'w-3 h-3' : 'w-4 h-4',
          checked
            ? size === 'sm'
              ? 'translate-x-3.5 bg-[var(--text-inverse)]'
              : 'translate-x-4.5 bg-[var(--text-inverse)]'
            : 'translate-x-0 bg-[var(--bg-surface)]',
        )}
      />
    </button>
  );
}
