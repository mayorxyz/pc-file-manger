import React, { useEffect, useRef, useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { Button, Card } from '../../../../components/ui';

export const SWATCHES = ['#3b82f6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#8b5cf6', '#9ca3af'];

const isHex = (v: string) => /^#[0-9a-f]{6}$/i.test(v);

export function Row({
  label,
  hint,
  stacked,
  children,
}: {
  label: string;
  hint?: string;
  stacked?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div
      className={`min-h-[44px] py-2 flex gap-x-4 gap-y-2 ${
        stacked ? 'flex-col items-stretch' : 'flex-wrap items-center justify-between'
      }`}
    >
      <div className="min-w-0">
        <div className="text-[13px] text-[var(--text-primary)]">{label}</div>
        {hint && <div className="text-[11px] text-[var(--text-tertiary)]">{hint}</div>}
      </div>
      <div className="flex items-center gap-2 flex-wrap">{children}</div>
    </div>
  );
}

export function Group({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      {title && (
        <div className="text-[11px] uppercase tracking-[0.08em] text-[var(--text-tertiary)]">{title}</div>
      )}
      <Card padding="sm" className="divide-y divide-[var(--border-hairline)] py-1">
        {children}
      </Card>
    </section>
  );
}

export function Switch({ checked, onChange }: { checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative h-5 w-9 shrink-0 rounded-[3px] border transition-colors ${
        checked
          ? 'bg-[var(--accent)] border-[var(--accent)]'
          : 'bg-[var(--bg-surface)] border-[var(--border-hairline)]'
      }`}
    >
      <span
        className={`absolute top-[2px] h-3 w-3 rounded-[2px] transition-[left] ${
          checked ? 'left-[20px] bg-white' : 'left-[2px] bg-[var(--text-secondary)]'
        }`}
      />
    </button>
  );
}

export function ColorField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <input
      type="color"
      value={isHex(value) ? value : '#000000'}
      onChange={(e) => onChange(e.target.value)}
      className="h-7 w-9 rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] cursor-pointer"
    />
  );
}

export function SliderField({
  value,
  min,
  max,
  step = 1,
  suffix = '',
  onChange,
}: {
  value: number;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
  onChange: (value: number) => void;
}) {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  const commit = () => {
    const n = Number(draft);
    if (draft.trim() === '' || Number.isNaN(n)) {
      setDraft(String(value));
      return;
    }
    const next = clamp(n);
    setDraft(String(next));
    if (next !== value) onChange(next);
  };
  const pct = ((value - min) / (max - min || 1)) * 100;

  return (
    <div className="flex items-center gap-3">
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ background: `linear-gradient(to right, var(--accent) ${pct}%, var(--border-hairline) ${pct}%)` }}
        className="h-1 w-36 cursor-pointer appearance-none rounded-[1px] [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:w-2 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-[2px] [&::-webkit-slider-thumb]:bg-[var(--text-primary)] [&::-moz-range-thumb]:h-3.5 [&::-moz-range-thumb]:w-2 [&::-moz-range-thumb]:rounded-[2px] [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-[var(--text-primary)]"
      />
      <div className="flex items-center gap-1">
        <input
          type="number"
          min={min}
          max={max}
          step={step}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commit();
            if (e.key === 'ArrowUp') {
              e.preventDefault();
              onChange(clamp(value + step));
            }
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              onChange(clamp(value - step));
            }
          }}
          className="h-7 w-14 px-1.5 text-right font-mono text-[11px] tabular-nums rounded-[var(--radius-control)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-primary)] [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
        />
        {suffix && <span className="w-4 text-[11px] text-[var(--text-tertiary)]">{suffix}</span>}
      </div>
    </div>
  );
}

export function SwatchGrid({
  value,
  onChange,
  colors = SWATCHES,
}: {
  value: string;
  onChange: (value: string) => void;
  colors?: string[];
}) {
  const current = value.toLowerCase();
  const isPreset = colors.some((c) => c.toLowerCase() === current);
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {colors.map((c) => {
        const on = c.toLowerCase() === current;
        return (
          <button
            key={c}
            type="button"
            aria-label={c}
            aria-pressed={on}
            onClick={() => onChange(c)}
            style={{ background: c }}
            className={`h-7 w-7 grid place-items-center rounded-[var(--radius-control)] border ${
              on ? 'border-[var(--text-primary)]' : 'border-[var(--border-hairline)]'
            }`}
          >
            {on && <Check size={14} className="text-white mix-blend-difference" />}
          </button>
        );
      })}
      <label
        style={!isPreset && isHex(value) ? { background: value } : undefined}
        className={`relative h-7 w-7 grid place-items-center cursor-pointer rounded-[var(--radius-control)] border ${
          isPreset ? 'border-dashed border-[var(--border-hairline)]' : 'border-[var(--text-primary)]'
        }`}
      >
        {isPreset ? (
          <Plus size={14} className="text-[var(--text-secondary)]" />
        ) : (
          <Check size={14} className="text-white mix-blend-difference" />
        )}
        <input
          type="color"
          value={isHex(value) ? value : '#000000'}
          onChange={(e) => onChange(e.target.value)}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        />
      </label>
    </div>
  );
}

export function ImagePicker({
  value,
  onFile,
  onRemove,
}: {
  value: string | null;
  onFile: (file: File) => void;
  onRemove: () => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const take = (file?: File) => {
    if (file && file.type.startsWith('image/')) onFile(file);
  };
  return (
    <div className="w-full max-w-[360px] space-y-2">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          take(e.dataTransfer.files?.[0]);
        }}
        className={`aspect-video w-full overflow-hidden rounded-[var(--radius-control)] border bg-[var(--bg-surface)] ${
          value ? 'border-solid' : 'border-dashed'
        } ${over ? 'border-[var(--accent)]' : 'border-[var(--border-hairline)]'}`}
      >
        {value ? (
          <img src={value} alt="" className="h-full w-full object-cover" />
        ) : (
          <button
            type="button"
            onClick={() => ref.current?.click()}
            className="h-full w-full text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            Choose image
          </button>
        )}
      </div>
      {value && (
        <div className="flex gap-2">
          <Button size="sm" variant="secondary" onClick={() => ref.current?.click()}>
            Replace
          </Button>
          <Button size="sm" variant="ghost" onClick={onRemove}>
            Remove
          </Button>
        </div>
      )}
      <input
        ref={ref}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          take(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
    </div>
  );
}

function Glyph({ kind }: { kind: string }) {
  const lines = (n: number, gap: number, y0: number) => (
    <>
      {Array.from({ length: n }, (_, i) => (
        <rect key={i} x="6" y={y0 + i * gap} width="44" height="3" fill="currentColor" fillOpacity=".6" />
      ))}
    </>
  );
  let body: React.ReactNode;
  switch (kind) {
    case 'fill':
      body = <rect x="1" y="1" width="54" height="34" fill="currentColor" fillOpacity=".45" />;
      break;
    case 'fit':
      body = <rect x="10" y="1" width="36" height="34" fill="currentColor" fillOpacity=".45" />;
      break;
    case 'stretch':
      body = (
        <>
          <rect x="1" y="1" width="54" height="34" fill="currentColor" fillOpacity=".25" />
          <path d="M6 18h44M10 14l-4 4 4 4M46 14l4 4-4 4" fill="none" stroke="currentColor" />
        </>
      );
      break;
    case 'tile':
      body = (
        <>
          {[0, 1, 2].map((x) =>
            [0, 1].map((y) => (
              <rect key={`${x}${y}`} x={5 + x * 17} y={5 + y * 16} width="14" height="13" fill="currentColor" fillOpacity=".45" />
            )),
          )}
        </>
      );
      break;
    case 'center':
      body = <rect x="18" y="10" width="20" height="16" fill="currentColor" fillOpacity=".5" />;
      break;
    case 'light':
      body = lines(3, 9, 7);
      break;
    case 'dark':
      body = (
        <>
          <rect x="1" y="1" width="54" height="34" fill="currentColor" fillOpacity=".8" />
          {[7, 16, 25].map((y) => (
            <rect key={y} x="6" y={y} width="44" height="3" fill="var(--bg-surface)" />
          ))}
        </>
      );
      break;
    case 'system':
      body = (
        <>
          <rect x="1" y="1" width="27" height="34" fill="currentColor" fillOpacity=".8" />
          {lines(3, 9, 7)}
        </>
      );
      break;
    case 'compact':
      body = lines(6, 5, 4);
      break;
    case 'normal':
      body = lines(4, 8, 5);
      break;
    case 'spacious':
      body = lines(3, 11, 5);
      break;
    case 'list':
      body = (
        <>
          {[6, 13, 20, 27].map((y) => (
            <g key={y}>
              <rect x="6" y={y} width="4" height="4" fill="currentColor" />
              <rect x="14" y={y + 0.5} width="36" height="3" fill="currentColor" fillOpacity=".5" />
            </g>
          ))}
        </>
      );
      break;
    case 'grid':
      body = (
        <>
          {[0, 1, 2].map((x) =>
            [0, 1].map((y) => (
              <rect key={`${x}${y}`} x={7 + x * 16} y={6 + y * 14} width="10" height="10" fill="currentColor" fillOpacity=".55" />
            )),
          )}
        </>
      );
      break;
    case 'details':
      body = (
        <>
          {[6, 14, 22].map((y) => (
            <g key={y}>
              <rect x="6" y={y} width="18" height="3" fill="currentColor" fillOpacity=".6" />
              <rect x="28" y={y} width="10" height="3" fill="currentColor" fillOpacity=".4" />
              <rect x="42" y={y} width="8" height="3" fill="currentColor" fillOpacity=".4" />
            </g>
          ))}
        </>
      );
      break;
    case 'left':
      body = (
        <>
          <rect x="1" y="1" width="16" height="34" fill="currentColor" fillOpacity=".45" />
          <rect x="22" y="8" width="28" height="3" fill="currentColor" fillOpacity=".5" />
          <rect x="22" y="16" width="28" height="3" fill="currentColor" fillOpacity=".5" />
        </>
      );
      break;
    case 'right':
      body = (
        <>
          <rect x="39" y="1" width="16" height="34" fill="currentColor" fillOpacity=".45" />
          <rect x="6" y="8" width="28" height="3" fill="currentColor" fillOpacity=".5" />
          <rect x="6" y="16" width="28" height="3" fill="currentColor" fillOpacity=".5" />
        </>
      );
      break;
    case 'on':
      body = (
        <>
          <rect x="30" y="12" width="16" height="12" fill="currentColor" />
          <rect x="20" y="12" width="8" height="12" fill="currentColor" fillOpacity=".5" />
          <rect x="12" y="12" width="6" height="12" fill="currentColor" fillOpacity=".25" />
        </>
      );
      break;
    case 'reduced':
      body = (
        <>
          <rect x="30" y="12" width="16" height="12" fill="currentColor" />
          <rect x="24" y="12" width="4" height="12" fill="currentColor" fillOpacity=".4" />
        </>
      );
      break;
    case 'off':
      body = <rect x="20" y="12" width="16" height="12" fill="currentColor" />;
      break;
    case 'image':
      body = <path d="M6 30l12-14 9 9 6-6 17 11z" fill="currentColor" fillOpacity=".5" />;
      break;
    case 'solid':
      body = <rect x="1" y="1" width="54" height="34" fill="currentColor" fillOpacity=".5" />;
      break;
    case 'gradient':
      body = (
        <>
          {[0, 1, 2, 3, 4].map((i) => (
            <rect key={i} x={1 + i * 10.8} y="1" width="10.8" height="34" fill="currentColor" fillOpacity={0.12 + i * 0.12} />
          ))}
        </>
      );
      break;
    default:
      body = <rect x="18" y="10" width="20" height="16" fill="currentColor" fillOpacity=".5" />;
  }
  return (
    <svg viewBox="0 0 56 36" className="h-9 w-14" aria-hidden>
      <rect x="1" y="1" width="54" height="34" rx="2" fill="none" stroke="currentColor" strokeOpacity=".5" />
      {body}
    </svg>
  );
}

export function OptionTiles<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
}) {
  return (
    <div className="grid w-full grid-cols-[repeat(auto-fill,minmax(88px,1fr))] gap-2">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.value)}
            className={`flex flex-col items-center gap-1.5 rounded-[var(--radius-control)] border bg-[var(--bg-surface)] px-2 py-2.5 ${
              on
                ? 'border-[var(--accent)] text-[var(--accent)]'
                : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Glyph kind={String(o.value)} />
            <span className="text-[12px]">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function ThemeCard({
  name,
  mode,
  accent,
  active,
  onApply,
  onRemove,
}: {
  name: string;
  mode: string;
  accent: string;
  active?: boolean;
  onApply: () => void;
  onRemove?: () => void;
}) {
  const light = mode === 'light';
  const chips = [light ? '#f4f5f7' : '#0e1014', light ? '#ffffff' : '#1a1e25', accent];
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onApply}
      onKeyDown={(e) => {
        if (e.key === 'Enter') onApply();
      }}
      className={`cursor-pointer rounded-[var(--radius-control)] border bg-[var(--bg-surface)] p-2.5 space-y-2 ${
        active ? 'border-[var(--accent)]' : 'border-[var(--border-hairline)]'
      }`}
    >
      <div className="flex gap-1">
        {chips.map((c, i) => (
          <span
            key={i}
            style={{ background: c }}
            className="h-6 flex-1 rounded-[2px] border border-[var(--border-hairline)]"
          />
        ))}
      </div>
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className={`truncate text-[12px] ${active ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'}`}>{name}</div>
          <div className="text-[11px] text-[var(--text-tertiary)]">{mode}</div>
        </div>
        {onRemove && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onRemove();
            }}
            className="text-[11px] text-[var(--text-secondary)] hover:text-[var(--status-crit)]"
          >
            Remove
          </button>
        )}
      </div>
    </div>
  );
}
