import React from 'react';
import { cn } from '../../lib/cn';

export interface GlassRangeProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'onChange' | 'min' | 'max' | 'step'> {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
}

/* Slider with a glass thumb and a filled track. Styles live in the .glass-range CSS (see glass-range.css). */
export function GlassRange({ value, onChange, min = 0, max = 100, step = 1, className, ...rest }: GlassRangeProps) {
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0;
  return (
    <input
      {...rest}
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className={cn('glass-range', className)}
      style={{ '--pct': `${pct}%`, ...rest.style } as React.CSSProperties}
    />
  );
}
