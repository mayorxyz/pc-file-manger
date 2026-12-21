import { useEffect, useId, useRef, useState } from 'react';

export interface GaugeArcProps {
  value: number; // 0-100 (or 0-max if max is provided)
  max?: number;
  label?: string;
  unit?: string;
  size?: number;
  capLabel?: string;
  showMinMax?: boolean;
  ticks?: number;
  /** Duration in ms for spring-like easing transitions */
  animationDuration?: number;
  /** Animate the displayed number alongside the arc */
  animateNumber?: boolean;
}

function useSmoothedValue(target: number, duration = 650) {
  const [displayed, setDisplayed] = useState(target);
  const currentRef = useRef(target);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const startVal = currentRef.current;
    const delta = target - startVal;
    if (Math.abs(delta) < 0.001) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || duration <= 0) {
      currentRef.current = target;
      setDisplayed(target);
      return;
    }

    const startTime = performance.now();

    // Smooth damped overshoot-free curve (quintic ease-out feels very natural on gauges)
    const easeOutQuint = (t: number) => 1 - Math.pow(1 - t, 5);

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const next = startVal + delta * easeOutQuint(progress);

      currentRef.current = next;
      setDisplayed(next);

      if (progress < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        currentRef.current = target;
        rafRef.current = null;
      }
    };

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
    }
    rafRef.current = requestAnimationFrame(step);

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [target, duration]);

  return displayed;
}

export function GaugeArc({
  value,
  max = 100,
  label = 'CPU',
  unit = '',
  size = 260,
  capLabel,
  showMinMax = true,
  ticks = 28,
  animationDuration = 700,
  animateNumber = true,
}: GaugeArcProps) {
  const id = useId();
  const safeMax = max > 0 ? max : 100;
  const clampedTarget = Math.max(0, Math.min(safeMax, value));

  const animatedValue = useSmoothedValue(clampedTarget, animationDuration);
  const ratio = animatedValue / safeMax;
  const pct = ratio * 100;

  const cx = size / 2;
  const cy = size * 0.56;
  const r = size * 0.39;
  const strokeWidth = Math.max(14, size * 0.088);

  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const pointOnArc = (angleDeg: number, radius = r) => ({
    x: cx + radius * Math.cos(toRad(angleDeg)),
    y: cy + radius * Math.sin(toRad(angleDeg)),
  });

  const describeArc = (startDeg: number, endDeg: number, radius = r) => {
    const start = pointOnArc(startDeg, radius);
    const end = pointOnArc(endDeg, radius);
    const largeArc = Math.abs(endDeg - startDeg) > 180 ? '1' : '0';
    const sweep = endDeg >= startDeg ? '1' : '0';
    return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArc} ${sweep} ${end.x} ${end.y}`;
  };

  // Threshold colors based on the smoothed percentage so color shifts stay synced with the arc
  const isCrit = pct >= 85;
  const isWarn = pct >= 65;

  const gradStart = isCrit
    ? 'var(--series-crit)'
    : isWarn
      ? 'var(--series-warn)'
      : 'var(--text-tertiary)';
  const gradEnd = isCrit
    ? 'var(--series-crit)'
    : isWarn
      ? 'var(--series-warn)'
      : 'var(--text-primary)';

  const activeAngle = 180 + ratio * 180;

  const capGapDeg =
    ratio > 0 && ratio < 1
      ? (strokeWidth / (2 * Math.PI * r)) * 360 * 0.85
      : 0;
  const tickStartRatio = Math.min(1, ratio + capGapDeg / 180);

  const outerR = r + strokeWidth * 0.78;
  const dotR = r - strokeWidth * 0.92;
  const tickInnerR = r - strokeWidth * 0.45;
  const tickOuterR = r + strokeWidth * 0.45;

  const height = size * 0.72;
  const rightFooterText = capLabel ?? `${safeMax} cap`;
  const shownNumber = Math.round(animateNumber ? animatedValue : clampedTarget);

  return (
    <div className="relative inline-flex flex-col items-center justify-center select-none">
      <svg
        width={size}
        height={height}
        viewBox={`0 0 ${size} ${height}`}
        className="overflow-visible"
      >
        <defs>
          <linearGradient id={`gauge-grad-${id}`} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop
              offset="0%"
              stopColor={gradStart}
              stopOpacity={isCrit || isWarn ? 0.55 : 0.48}
            />
            <stop offset="100%" stopColor={gradEnd} stopOpacity={1} />
          </linearGradient>
        </defs>

        {/* Outer hairline reference arc */}
        <path
          d={describeArc(180, 360, outerR)}
          fill="none"
          stroke="var(--border-strong)"
          strokeWidth={1}
          opacity={0.55}
        />

        {/* Remaining radial ticks on the unfilled portion */}
        {Array.from({ length: ticks + 1 }).map((_, i) => {
          const t = i / ticks;
          if (t < tickStartRatio) return null;

          // Feather the first tick next to the cap for a softer transition
          const edgeFade = Math.min(1, (t - tickStartRatio) / 0.04);
          const angleDeg = 180 + t * 180;
          const rad = toRad(angleDeg);
          const x1 = cx + tickInnerR * Math.cos(rad);
          const y1 = cy + tickInnerR * Math.sin(rad);
          const x2 = cx + tickOuterR * Math.cos(rad);
          const y2 = cy + tickOuterR * Math.sin(rad);

          return (
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="var(--border-strong)"
              strokeWidth={Math.max(1.5, size * 0.0085)}
              strokeLinecap="butt"
              opacity={0.85 * Math.max(0, edgeFade)}
            />
          );
        })}

        {/* Inner dotted arc under the filled side */}
        {ratio > 0.02 && (
          <path
            d={describeArc(180, Math.max(182, activeAngle - 4), dotR)}
            fill="none"
            stroke="var(--text-tertiary)"
            strokeWidth={Math.max(1.5, size * 0.008)}
            strokeDasharray={`0 ${size * 0.032}`}
            strokeLinecap="round"
            opacity={0.75}
          />
        )}

        {/* Main thick rounded progress arc */}
        {ratio > 0.002 && (
          <path
            d={describeArc(180, activeAngle, r)}
            fill="none"
            stroke={`url(#gauge-grad-${id})`}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
        )}

        {/* Main value */}
        <text
          x={cx}
          y={cy - size * 0.08}
          textAnchor="middle"
          className="fill-[var(--text-primary)] font-medium tabular-nums"
          style={{
            fontSize: size * 0.21,
            letterSpacing: '-0.03em',
          }}
        >
          {shownNumber}
          {unit && (
            <tspan
              className="fill-[var(--text-secondary)] font-normal"
              style={{ fontSize: size * 0.075 }}
              dx={2}
            >
              {unit}
            </tspan>
          )}
        </text>

        {/* Sub-label */}
        <text
          x={cx}
          y={cy + size * 0.035}
          textAnchor="middle"
          className="fill-[var(--text-tertiary)] font-mono"
          style={{
            fontSize: Math.max(9, size * 0.041),
            letterSpacing: '0.14em',
          }}
        >
          {label.toUpperCase()}
        </text>

        {/* Bottom-left / bottom-right scale labels */}
        {showMinMax && (
          <>
            <text
              x={cx - outerR}
              y={cy + size * 0.12}
              textAnchor="start"
              className="fill-[var(--text-tertiary)] font-mono tabular-nums"
              style={{ fontSize: Math.max(9, size * 0.042) }}
            >
              0
            </text>
            <text
              x={cx + outerR}
              y={cy + size * 0.12}
              textAnchor="end"
              className="fill-[var(--text-tertiary)] font-mono tabular-nums"
              style={{ fontSize: Math.max(9, size * 0.042) }}
            >
              {rightFooterText}
            </text>
          </>
        )}
      </svg>
    </div>
  );
}