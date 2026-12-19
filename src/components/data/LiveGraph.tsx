export interface LiveGraphProps {
  data: number[];
  height?: number;
  max?: number;
  color?: string;
  showGrid?: boolean;
  label?: string;
}

export function LiveGraph({
  data,
  height = 56,
  max = 100,
  color = 'var(--series-1)',
  showGrid = false,
}: LiveGraphProps) {
  const width = 300;
  const step = width / Math.max(1, data.length - 1);
  const pts = data.map((v, i) => {
    const x = i * step;
    const y = height - Math.max(0, Math.min(1, v / max)) * (height - 4) - 2;
    return [x, y] as const;
  });
  const line = pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const area = `0,${height} ${line} ${width},${height}`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className="w-full block rounded-[4px] bg-[var(--bg-surface-subtle)] border border-[var(--border-hairline)]"
      style={{ height }}
    >
      {showGrid && (
        <>
          <line x1="0" y1={height * 0.25} x2={width} y2={height * 0.25} stroke="var(--border-hairline)" strokeDasharray="3 3" />
          <line x1="0" y1={height * 0.5} x2={width} y2={height * 0.5} stroke="var(--border-hairline)" strokeDasharray="3 3" />
          <line x1="0" y1={height * 0.75} x2={width} y2={height * 0.75} stroke="var(--border-hairline)" strokeDasharray="3 3" />
        </>
      )}
      <polygon points={area} fill={color} fillOpacity="0.08" />
      <polyline points={line} fill="none" stroke={color} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
