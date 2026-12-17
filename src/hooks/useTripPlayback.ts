import { useEffect, useState } from 'react';
import type { LocationHistoryPoint } from '@/types/tracking.types';

export function useTripPlayback(points: ReadonlyArray<LocationHistoryPoint>) {
  const [playing, setPlaying] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [speedMultiplier, setSpeedMultiplier] = useState<1 | 2 | 5 | 10>(1);

  const maxIdx = Math.max(0, points.length - 1);

  useEffect(() => {
    if (!playing || points.length <= 1) return undefined;
    const intervalMs = Math.max(150, Math.round(1400 / speedMultiplier));
    const timer = window.setInterval(() => {
      setCurrentIndex((prev) => {
        if (prev >= maxIdx) {
          setPlaying(false);
          return maxIdx;
        }
        return prev + 1;
      });
    }, intervalMs);

    return () => {
      window.clearInterval(timer);
    };
  }, [playing, speedMultiplier, maxIdx, points.length]);

  const play = (): void => {
    if (currentIndex >= maxIdx) setCurrentIndex(0);
    setPlaying(true);
  };
  const pause = (): void => setPlaying(false);
  const restart = (): void => {
    setPlaying(false);
    setCurrentIndex(0);
  };
  const seek = (index: number): void => {
    setCurrentIndex(Math.max(0, Math.min(maxIdx, index)));
  };
  const prevEvent = (): void => seek(currentIndex - 1);
  const nextEvent = (): void => seek(currentIndex + 1);

  return {
    playing,
    currentIndex,
    currentPoint: points[currentIndex] ?? null,
    speedMultiplier,
    setSpeedMultiplier,
    play,
    pause,
    restart,
    seek,
    prevEvent,
    nextEvent,
  };
}
