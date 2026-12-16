import { useEffect } from 'react';
import { useDashboardStore } from '@/stores/dashboard.store';

export function useDashboardSimulation(workspaceId: string, intervalMs = 4500): void {
  const simulationStatus = useDashboardStore((s) => s.simulationStatus);
  const advanceSimulationTick = useDashboardStore((s) => s.advanceSimulationTick);

  useEffect(() => {
    if (simulationStatus !== 'running') return undefined;

    const timer = window.setInterval(() => {
      advanceSimulationTick(workspaceId);
    }, intervalMs);

    return () => {
      window.clearInterval(timer);
    };
  }, [simulationStatus, workspaceId, intervalMs, advanceSimulationTick]);
}
