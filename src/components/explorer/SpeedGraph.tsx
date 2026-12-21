import { useId } from 'react';

interface SpeedGraphProps {
  /** MB/s samples, oldest first, one per second. */
  samples: number[];
  windowSize?: number;
  height?: number;
  color?: string;
}

const WIDTH = 600;

function niceMax(value: number) {
  if (value <= 10) return 10;
  const step = value < 100 ? 10 : value < 500 ? 50 : 100;
  return Math.ceil(value / step) * step;
}

function smooth(points: [number, number][]) {
  if (points.length < 2) return '';

  let path = `M ${points[0][0].toFixed(1)} ${points[0][1].toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    path += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return path;
}

/** Task-Manager-style throughput graph. New samples enter from the right. */
export function SpeedGraph({
  samples,
  windowSize = 60,
  height = 110,
  color = 'var(--accent-primary)',
}: SpeedGraphProps) {
  const uid = useId();
  const safeWindowSize = Math.max(2, windowSize);
  const yMax = niceMax(Math.max(0, ...samples));
  const count = samples.length;
  const stepX = WIDTH / (safeWindowSize - 1);
  const points: [number, number][] = samples.map((sample, index) => [
    WIDTH - (count - 1 - index) * stepX,
    height - (Math.min(sample, yMax) / yMax) * (height - 4) - 2,
  ]);
  const line = smooth(points);
  const area = line
    ? `${line} L ${points[count - 1][0]} ${height} L ${points[0][0]} ${height} Z`
    : '';

  return (
    <div className="relative overflow-hidden rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
      <span className="absolute left-2 top-1.5 text-[11px] text-[var(--text-tertiary)] tabular-nums">{yMax} MB/s</span>
      <span className="absolute left-2 bottom-1.5 text-[11px] text-[var(--text-tertiary)]">0</span>
      <span className="absolute right-2 bottom-1.5 text-[11px] text-[var(--text-tertiary)]">Now</span>
      <span className="absolute left-1/2 bottom-1.5 -translate-x-1/2 text-[11px] text-[var(--text-tertiary)]">{safeWindowSize}s ago</span>

      <svg
        viewBox={`0 0 ${WIDTH} ${height}`}
        preserveAspectRatio="none"
        className="block w-full"
        style={{ height }}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`speed-graph-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.35" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((fraction) => (
          <line
            key={fraction}
            x1={0}
            x2={WIDTH}
            y1={height * fraction}
            y2={height * fraction}
            stroke="var(--border-hairline)"
            strokeDasharray="3 4"
            vectorEffect="non-scaling-stroke"
          />
        ))}
        {[0.25, 0.5, 0.75].map((fraction) => (
          <line
            key={`vertical-${fraction}`}
            y1={0}
            y2={height}
            x1={WIDTH * fraction}
            x2={WIDTH * fraction}
            stroke="var(--border-hairline)"
            strokeDasharray="3 4"
            vectorEffect="non-scaling-stroke"
          />
        ))}
        {area && <path d={area} fill={`url(#speed-graph-${uid})`} />}
        {line && (
          <path
            d={line}
            fill="none"
            stroke={color}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        )}
      </svg>
    </div>
  );
}
