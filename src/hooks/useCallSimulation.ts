import { useEffect } from 'react';
import { useConversationsStore } from '@/stores/conversations.store';

export function useCallSimulation(workspaceId: string, intervalMs = 3500): void {
  const simulationStatus = useConversationsStore((s) => s.simulationStatus);
  const advanceSimulationTick = useConversationsStore((s) => s.advanceSimulationTick);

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
