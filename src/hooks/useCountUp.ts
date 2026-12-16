import { useEffect, useState } from 'react';

export interface UseCountUpOptions {
  target: number;
  start: boolean;
  durationMs?: number;
  reducedMotion?: boolean;
}

export function useCountUp({
  target,
  start,
  durationMs = 1300,
  reducedMotion = false,
}: UseCountUpOptions): number {
  const [value, setValue] = useState<number>(() => (reducedMotion ? target : 0));

  useEffect(() => {
    if (reducedMotion) {
      setValue(target);
      return;
    }
    if (!start) return;

    let frameId = 0;
    let startTime: number | null = null;

    const tick = (timestamp: number): void => {
      if (startTime === null) startTime = timestamp;
      const progress = Math.min(1, (timestamp - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(target * eased));
      if (progress < 1) {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [target, start, durationMs, reducedMotion]);

  return value;
}
