export interface LineSeriesPoint {
  label: string;
  actual?: number;
  projected?: number;
}

export function TrendLineChart({
  data,
  height = 200,
  limitValue,
  limitLabel,
  unit = 'GB',
}: {
  data: LineSeriesPoint[];
  height?: number;
  limitValue?: number;
  limitLabel?: string;
  unit?: string;
}) {
  const width = 680;
  const padL = 44;
  const padR = 16;
  const padT = 18;
  const padB = 28;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;

  const allVals = data.flatMap((d) => [d.actual, d.projected].filter((v): v is number => typeof v === 'number'));
  if (limitValue) allVals.push(limitValue);
  const maxVal = Math.max(...allVals, 1) * 1.05;
  const minVal = Math.min(...allVals, 0) * 0.9;
  const range = maxVal - minVal || 1;

  const xAt = (i: number) => padL + (i / Math.max(1, data.length - 1)) * innerW;
  const yAt = (v: number) => padT + (1 - (v - minVal) / range) * innerH;

  const actualPts = data
    .map((d, i) => (typeof d.actual === 'number' ? `${xAt(i).toFixed(1)},${yAt(d.actual).toFixed(1)}` : null))
    .filter(Boolean)
    .join(' ');

  const projPts = data
    .map((d, i) => (typeof d.projected === 'number' ? `${xAt(i).toFixed(1)},${yAt(d.projected).toFixed(1)}` : null))
    .filter(Boolean)
    .join(' ');

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto block">
      {[0, 0.5, 1].map((t) => {
        const y = padT + t * innerH;
        const val = maxVal - t * range;
        return (
          <g key={t}>
            <line x1={padL} y1={y} x2={width - padR} y2={y} stroke="var(--border-hairline)" />
            <text x={padL - 8} y={y + 4} textAnchor="end" className="fill-[var(--text-tertiary)] font-mono" style={{ fontSize: 10 }}>
              {Math.round(val)}
              {unit === '%' ? '%' : ''}
            </text>
          </g>
        );
      })}
      {limitValue && (
        <g>
          <line
            x1={padL}
            y1={yAt(limitValue)}
            x2={width - padR}
            y2={yAt(limitValue)}
            stroke="var(--series-crit)"
            strokeDasharray="4 4"
            strokeWidth="1.2"
          />
          {limitLabel && (
            <text
              x={width - padR}
              y={yAt(limitValue) - 5}
              textAnchor="end"
              className="fill-[var(--status-crit)] font-mono"
              style={{ fontSize: 10 }}
            >
              {limitLabel}
            </text>
          )}
        </g>
      )}
      {actualPts && <polyline points={actualPts} fill="none" stroke="var(--series-1)" strokeWidth="2" />}
      {projPts && (
        <polyline points={projPts} fill="none" stroke="var(--series-warn)" strokeWidth="2" strokeDasharray="5 4" />
      )}
      <text x={padL} y={height - 6} className="fill-[var(--text-tertiary)] font-mono" style={{ fontSize: 10 }}>
        {data[0]?.label}
      </text>
      <text
        x={padL + innerW / 2}
        y={height - 6}
        textAnchor="middle"
        className="fill-[var(--text-tertiary)] font-mono"
        style={{ fontSize: 10 }}
      >
        {data[Math.floor(data.length / 2)]?.label}
      </text>
      <text
        x={width - padR}
        y={height - 6}
        textAnchor="end"
        className="fill-[var(--text-tertiary)] font-mono"
        style={{ fontSize: 10 }}
      >
        {data[data.length - 1]?.label}
      </text>
    </svg>
  );
}
