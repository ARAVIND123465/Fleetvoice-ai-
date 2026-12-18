import { useEffect } from 'react';
import { useWorkflowExecutionStore } from '@/stores/workflowExecution.store';

export function useWorkflowSimulation(): void {
  const simulationRunning = useWorkflowExecutionStore((s) => s.simulationRunning);
  const tickSimulationHeartbeat = useWorkflowExecutionStore((s) => s.tickSimulationHeartbeat);

  useEffect(() => {
    if (!simulationRunning) return;
    const timer = window.setInterval(() => {
      tickSimulationHeartbeat();
    }, 3000);
    return () => {
      window.clearInterval(timer);
    };
  }, [simulationRunning, tickSimulationHeartbeat]);
}
