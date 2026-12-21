import { useEffect, useRef, useState } from 'react';

function prefersReducedMotion() {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Smoothly animates a 0-100 progress value towards its target so segmented
 * indicators fill one segment after another in order.
 *
 * Uses a single requestAnimationFrame loop that chases the latest target, so
 * frequent value updates retarget the glide instead of restarting it.
 */
export function useAnimatedProgress(value: number, segments: number) {
  const target = Math.min(100, Math.max(0, value));
  const segmentCount = Math.max(1, segments);

  const [display, setDisplay] = useState(0);
  const displayRef = useRef(0);
  const targetRef = useRef(target);
  const segmentsRef = useRef(segmentCount);
  const fromRef = useRef(0);
  const startRef = useRef(0);
  const durationRef = useRef(0);
  const frameRef = useRef<number | null>(null);

  segmentsRef.current = segmentCount;

  useEffect(() => {
    targetRef.current = target;

    if (prefersReducedMotion() || Math.abs(target - displayRef.current) < 0.01) {
      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
        frameRef.current = null;
      }
      displayRef.current = target;
      setDisplay(target);
      return;
    }

    // If a glide is already in flight, just let it retarget to the latest value.
    if (frameRef.current !== null) return;

    fromRef.current = displayRef.current;
    startRef.current = performance.now();
    // Space the animation out so each segment gets a turn, clamped to stay snappy.
    const deltaSegments = (Math.abs(target - fromRef.current) / 100) * segmentsRef.current;
    durationRef.current = Math.min(1400, Math.max(180, deltaSegments * 28));

    const tick = (now: number) => {
      const t = Math.min(1, (now - startRef.current) / durationRef.current);
      // Ease out so it glides into the final value.
      const eased = 1 - (1 - t) * (1 - t);
      const next = fromRef.current + (targetRef.current - fromRef.current) * eased;
      displayRef.current = next;
      setDisplay(next);
      if (t < 1) {
        frameRef.current = requestAnimationFrame(tick);
      } else {
        frameRef.current = null;
      }
    };

    frameRef.current = requestAnimationFrame(tick);
  }, [target]);

  useEffect(
    () => () => {
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    },
    [],
  );

  return display;
}
