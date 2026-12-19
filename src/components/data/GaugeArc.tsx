export interface GaugeArcProps {
  value: number; // 0-100
  label?: string;
  unit?: string;
  size?: number;
}

export function GaugeArc({ value, label = 'CPU', unit = '%', size = 210 }: GaugeArcProps) {
  const clamped = Math.max(0, Math.min(100, value));
  const cx = size / 2;
  const cy = size * 0.54;
  const r = size * 0.4;
  const ticks = 32;

  const activeColor =
    clamped >= 85
      ? 'var(--series-crit)'
      : clamped >= 65
        ? 'var(--series-warn)'
        : 'var(--series-1)';

  return (
    <div className="relative flex flex-col items-center justify-center">
      <svg width={size} height={size * 0.62} viewBox={`0 0 ${size} ${size * 0.62}`}>
        {Array.from({ length: ticks + 1 }).map((_, i) => {
          const angleDeg = 180 + (i / ticks) * 180;
          const rad = (angleDeg * Math.PI) / 180;
          const isMajor = i % 8 === 0;
          const innerR = isMajor ? r - 12 : r - 7;
          const outerR = r + 2;
          const x1 = cx + innerR * Math.cos(rad);
          const y1 = cy + innerR * Math.sin(rad);
          const x2 = cx + outerR * Math.cos(rad);
          const y2 = cy + outerR * Math.sin(rad);
          const filled = (i / ticks) * 100 <= clamped;

          return (
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={filled ? activeColor : 'var(--border-strong)'}
              strokeWidth={isMajor ? 2.5 : 1.75}
              strokeLinecap="round"
            />
          );
        })}
        <text
          x={cx}
          y={cy - 14}
          textAnchor="middle"
          className="fill-[var(--text-primary)] font-medium tabular-nums"
          style={{ fontSize: 38, letterSpacing: '-0.03em' }}
        >
          {Math.round(clamped)}
          <tspan style={{ fontSize: 16 }} className="fill-[var(--text-secondary)]">
            {unit}
          </tspan>
        </text>
        <text
          x={cx}
          y={cy + 6}
          textAnchor="middle"
          className="fill-[var(--text-tertiary)] font-mono"
          style={{ fontSize: 10, letterSpacing: '0.12em' }}
        >
          {label.toUpperCase()}
        </text>
      </svg>
    </div>
  );
}
