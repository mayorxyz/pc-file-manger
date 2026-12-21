import { useId, useMemo, useRef, useState } from 'react';

export interface LineSeriesPoint {
  label: string;
  actual?: number;
  projected?: number;
}

export interface TrendLineChartProps {
  data: LineSeriesPoint[];
  height?: number;
  limitValue?: number;
  limitLabel?: string;
  unit?: string;
  title?: string;
  /** Uncertainty spread around forecast (0.08 = ±8%) */
  projectionBand?: number;
  /** Overrides the auto-generated headline */
  headline?: string;
}

type P = { i: number; x: number; y: number; v: number };

const line = (pts: P[]) =>
  pts.map((p, k) => `${k ? 'L' : 'M'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');

export function TrendLineChart({
  data,
  height = 240,
  limitValue,
  limitLabel = 'Limit',
  unit = 'GB',
  title = 'Storage forecast',
  projectionBand = 0.08,
  headline: headlineOverride,
}: TrendLineChartProps) {
  const uid = useId();
  const ref = useRef<SVGSVGElement | null>(null);
  const [hover, setHover] = useState<number | null>(null);

  const W = 680;
  const padL = 52, padR = 20, padT = 20, padB = 32;
  const innerW = W - padL - padR;
  const innerH = Math.max(100, height - padT - padB);
  const hasLimit = typeof limitValue === 'number' && Number.isFinite(limitValue);

  const fmt = (v: number) =>
    unit === '%' ? `${Math.round(v)}%` : `${Math.round(v * 10) / 10} ${unit}`;

  const m = useMemo(() => {
    const vals = data.flatMap((d) =>
      [d.actual, d.projected].filter((v): v is number => typeof v === 'number'),
    );
    if (hasLimit) vals.push(limitValue as number);
    const max = Math.max(...vals, 1) * 1.1;
    const xAt = (i: number) => padL + (i / Math.max(1, data.length - 1)) * innerW;
    const yAt = (v: number) => padT + (1 - v / max) * innerH;

    const actual: P[] = [];
    const proj: P[] = [];
    data.forEach((d, i) => {
      if (typeof d.actual === 'number') actual.push({ i, x: xAt(i), y: yAt(d.actual), v: d.actual });
      if (typeof d.projected === 'number') proj.push({ i, x: xAt(i), y: yAt(d.projected), v: d.projected });
    });
    const last = actual[actual.length - 1];
    const fc = last && proj.length && proj[0].i > last.i ? [last, ...proj] : proj;

    const breach = hasLimit ? proj.find((p) => p.v >= (limitValue as number)) : undefined;
    const end = proj[proj.length - 1] ?? last;

    const upper = fc.map((p) => ({ ...p, y: yAt(p.v * (1 + projectionBand)) }));
    const lower = fc.map((p) => ({ ...p, y: yAt(Math.max(0, p.v * (1 - projectionBand))) })).reverse();
    const band = fc.length > 1 ? `${line(upper)} ${line(lower).replace('M', 'L')} Z` : '';

    const ticks = [0, 1 / 3, 2 / 3, 1].map((t) => ({ y: padT + t * innerH, v: max * (1 - t) }));
    const n = data.length;
    const xt = Array.from(new Set([0, Math.round((n - 1) / 3), Math.round(((n - 1) * 2) / 3), n - 1])).filter(
      (i) => i >= 0 && i < n,
    );
    return { xAt, yAt, actual, fc, last, end, breach, band, ticks, xt };
  }, [data, limitValue, hasLimit, projectionBand, innerH, innerW]);

  const limitY = hasLimit ? Math.min(padT + innerH, Math.max(padT, m.yAt(limitValue as number))) : null;

  // Plain-language headline
  let headline = 'Not enough data yet';
  let tone: 'ok' | 'bad' = 'ok';
  if (m.last) {
    headline = `Using ${fmt(m.last.v)} now`;
    if (hasLimit) {
      const lim = limitValue as number;
      if (m.breach) {
        headline = `Will hit the ${limitLabel} around ${data[m.breach.i].label}`;
        tone = 'bad';
      } else if (m.end) {
        headline = `${fmt(lim - m.end.v)} to spare through ${data[data.length - 1].label}`;
      }
    }
  }

  if (headlineOverride) headline = headlineOverride;

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r || !r.width || !data.length) return;
    const x = ((e.clientX - r.left) / r.width) * W;
    const idx = Math.round(((x - padL) / innerW) * (data.length - 1));
    setHover(Math.max(0, Math.min(data.length - 1, idx)));
  };

  const hp = hover !== null ? data[hover] : null;
  const hx = hover !== null ? m.xAt(hover) : 0;
  const flip = hover !== null && hover > data.length * 0.6;

  return (
    <div className="relative w-full select-none">
      <div className="mb-3">
        <div className="text-[13px] text-[var(--text-secondary)]">{title}</div>
        <div
          className={`text-[18px] font-semibold leading-tight ${
            tone === 'bad' ? 'text-[var(--status-crit)]' : 'text-[var(--text-primary)]'
          }`}
        >
          {headline}
        </div>
      </div>

      <svg
        ref={ref}
        viewBox={`0 0 ${W} ${height}`}
        className="w-full h-auto block overflow-visible touch-none"
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
        role="img"
        aria-label={`${title}: ${headline}`}
      >
        <defs>
          <linearGradient id={`fill-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--text-primary)" stopOpacity="0.14" />
            <stop offset="100%" stopColor="var(--text-primary)" stopOpacity="0" />
          </linearGradient>
        </defs>

        {m.ticks.map((t, i) => (
          <g key={i}>
            <line x1={padL} x2={W - padR} y1={t.y} y2={t.y} stroke="var(--border-hairline)" />
            <text x={padL - 8} y={t.y + 4} textAnchor="end" fontSize={12} className="fill-[var(--text-tertiary)]">
              {unit === '%' ? `${Math.round(t.v)}%` : Math.round(t.v)}
            </text>
          </g>
        ))}

        {/* Likely range */}
        {m.band && <path d={m.band} fill="var(--series-warn)" fillOpacity={0.16} />}

        {/* Used so far: area + solid line */}
        {m.actual.length > 1 && (
          <path
            d={`${line(m.actual)} L ${m.actual[m.actual.length - 1].x} ${padT + innerH} L ${m.actual[0].x} ${padT + innerH} Z`}
            fill={`url(#fill-${uid})`}
          />
        )}
        {m.fc.length > 1 && (
          <path d={line(m.fc)} fill="none" stroke="var(--series-warn)" strokeWidth={2.5} strokeDasharray="6 4" strokeLinecap="round" />
        )}
        {m.actual.length > 0 && (
          <path d={line(m.actual)} fill="none" stroke="var(--text-primary)" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
        )}

        {/* Limit */}
        {limitY !== null && (
          <g>
            <line x1={padL} x2={W - padR} y1={limitY} y2={limitY} stroke="var(--series-crit)" strokeWidth={2} />
            <text x={W - padR} y={limitY - 6} textAnchor="end" fontSize={12} fontWeight={600} className="fill-[var(--status-crit)]">
              {limitLabel} ({fmt(limitValue as number)})
            </text>
          </g>
        )}

        {/* Direct labels */}
        {m.last && (
          <g>
            <circle cx={m.last.x} cy={m.last.y} r={5} fill="var(--text-primary)" />
            <text x={m.last.x} y={m.last.y - 12} textAnchor="middle" fontSize={12} fontWeight={600} className="fill-[var(--text-primary)]">
              Now
            </text>
          </g>
        )}
        {m.fc.length > 1 && (() => {
          const mid = m.fc[Math.floor(m.fc.length / 2)];
          const labelY =
            limitY !== null && Math.abs(mid.y - 14 - (limitY - 6)) < 20 ? mid.y + 18 : mid.y - 14;
          return (
            <text x={mid.x} y={labelY} textAnchor="middle" fontSize={12} className="fill-[var(--series-warn)]">
              Expected
            </text>
          );
        })()}
        {m.breach && (
          <g>
            <circle cx={m.breach.x} cy={m.breach.y} r={5} fill="var(--series-crit)" />
          </g>
        )}

        {m.xt.map((i) => (
          <text
            key={i}
            x={m.xAt(i)}
            y={height - 8}
            textAnchor={i === 0 ? 'start' : i === data.length - 1 ? 'end' : 'middle'}
            fontSize={12}
            className="fill-[var(--text-tertiary)]"
          >
            {data[i].label}
          </text>
        ))}

        {hp && (
          <line x1={hx} x2={hx} y1={padT} y2={padT + innerH} stroke="var(--border-strong)" strokeDasharray="3 3" />
        )}
      </svg>

      {/* Legend in plain words */}
      <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-[12px] text-[var(--text-secondary)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-4 h-[2.5px] bg-[var(--text-primary)]" /> Used so far
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-4 h-[2.5px] border-t-2 border-dashed border-[var(--series-warn)]" /> Expected
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-4 h-2.5 rounded-sm bg-[var(--series-warn)]/20" /> Likely range
        </span>
      </div>

      {hp && (
        <div
          className="pointer-events-none absolute top-14 z-20 px-3 py-2 rounded-[var(--radius-control)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] min-w-[150px] text-[12px]"
          style={{
            boxShadow: 'var(--shadow-popover)',
            left: flip ? 'auto' : `${Math.min(70, (hx / W) * 100 + 2)}%`,
            right: flip ? `${Math.min(70, 100 - (hx / W) * 100 + 2)}%` : 'auto',
          }}
        >
          <div className="font-semibold text-[var(--text-primary)] mb-1">{hp.label}</div>
          {typeof hp.actual === 'number' && (
            <div className="flex justify-between gap-3">
              <span className="text-[var(--text-secondary)]">Used</span>
              <span className="text-[var(--text-primary)]">{fmt(hp.actual)}</span>
            </div>
          )}
          {typeof hp.projected === 'number' && (
            <div className="flex justify-between gap-3">
              <span className="text-[var(--text-secondary)]">Expected</span>
              <span className="text-[var(--series-warn)]">{fmt(hp.projected)}</span>
            </div>
          )}
          {hasLimit && typeof (hp.projected ?? hp.actual) === 'number' && (
            <div className="flex justify-between gap-3">
              <span className="text-[var(--text-secondary)]">Left</span>
              <span className="text-[var(--text-primary)]">
                {fmt((limitValue as number) - (hp.projected ?? hp.actual)!)}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
