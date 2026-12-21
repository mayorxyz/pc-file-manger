import React, { useLayoutEffect, useRef, useState } from 'react';
import { cn } from '../../lib/cn';

export interface SegmentedOption<T extends string = string> {
  value: T;
  label: string;
  icon?: React.ReactNode;
}

export interface SegmentedControlProps<T extends string = string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  size?: 'sm' | 'md';
  className?: string;
}

/* Same glass look as the sidebar's selected item */
const glassStyle: React.CSSProperties = {
  background:
    'linear-gradient(180deg, color-mix(in srgb, var(--text-primary) 16%, transparent) 0%, color-mix(in srgb, var(--text-primary) 6%, transparent) 100%)',
  border: '1px solid color-mix(in srgb, var(--text-primary) 18%, transparent)',
  boxShadow: [
    'inset 0 1px 0 rgba(255,255,255,0.28)',
    'inset 0 -1px 0 rgba(0,0,0,0.30)',
    '0 6px 14px -4px rgba(0,0,0,0.45)',
    '0 1px 2px rgba(0,0,0,0.30)',
  ].join(', '),
  backdropFilter: 'blur(10px) saturate(140%)',
  WebkitBackdropFilter: 'blur(10px) saturate(140%)',
};

export function SegmentedControl<T extends string = string>({
  options,
  value,
  onChange,
  size = 'md',
  className,
}: SegmentedControlProps<T>) {
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null);
  const optionKey = options.map((o) => `${o.value}:${o.label}`).join('|');

  // Measure the selected button so the glass pill can slide to it
  useLayoutEffect(() => {
    const measure = () => {
      const el = btnRefs.current[value];
      if (!el) return;
      const left = el.offsetLeft;
      const width = el.offsetWidth;
      setPill((p) => (p && p.left === left && p.width === width ? p : { left, width }));
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [value, optionKey, size]);

  return (
    <div
      role="group"
      style={{ boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.35)' }}
      className={cn(
        'relative inline-flex items-center p-0.5 rounded-[var(--radius-control)] bg-[var(--bg-surface-hover)] border border-[var(--border-hairline)]',
        className,
      )}
    >
      {/* Sliding glass pill */}
      <span
        aria-hidden="true"
        style={{
          ...glassStyle,
          top: 2,
          bottom: 2,
          left: pill?.left ?? 0,
          width: pill?.width ?? 0,
          opacity: pill ? 1 : 0,
        }}
        className="pointer-events-none absolute overflow-hidden rounded-[6px] transition-[left,width,opacity] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]"
      >
        <span className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/[0.12] to-transparent" />
      </span>

      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            ref={(el) => {
              btnRefs.current[opt.value] = el;
            }}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              'relative z-10 inline-flex items-center gap-1.5 rounded-[6px] font-medium whitespace-nowrap shrink-0 border border-transparent transition-colors duration-200 ease-out cursor-pointer',
              size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-[13px]',
              active
                ? 'text-[var(--text-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
            )}
          >
            {opt.icon}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}