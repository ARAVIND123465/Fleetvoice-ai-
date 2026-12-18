import { useEffect } from 'react';
import { useIncidentsStore } from '@/stores/incidents.store';

export function useIncidentSimulation(workspaceId: string): void {
  const status = useIncidentsStore((s) => s.simulation.status);
  const advanceSimulationStep = useIncidentsStore((s) => s.advanceSimulationStep);

  useEffect(() => {
    if (status !== 'running') return;
    const timer = window.setInterval(() => {
      advanceSimulationStep(workspaceId);
    }, 3200);
    return () => {
      window.clearInterval(timer);
    };
  }, [status, workspaceId, advanceSimulationStep]);
}
