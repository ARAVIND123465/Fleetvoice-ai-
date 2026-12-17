import { useEffect } from 'react';
import { useTrackingStore } from '@/stores/tracking.store';

export function useTrackingSimulation(workspaceId: string): void {
  const status = useTrackingStore((s) => s.simulation.status);
  const speedMultiplier = useTrackingStore((s) => s.simulation.speedMultiplier);
  const advanceSimulationTick = useTrackingStore((s) => s.advanceSimulationTick);

  useEffect(() => {
    if (status !== 'running') return undefined;
    const intervalMs = Math.max(700, Math.round(2800 / speedMultiplier));
    const timer = window.setInterval(() => {
      advanceSimulationTick(workspaceId);
    }, intervalMs);
    return () => {
      window.clearInterval(timer);
    };
  }, [status, speedMultiplier, workspaceId, advanceSimulationTick]);
}
