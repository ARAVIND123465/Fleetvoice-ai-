import { useMemo } from 'react';
import { useWorkflowExecutionStore } from '@/stores/workflowExecution.store';
import { useWorkspaceStore } from '@/stores/workspace.store';

export function useWorkflowHistory(workflowId?: string) {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const allExecutions = useWorkflowExecutionStore((s) => s.executions);

  return useMemo(
    () =>
      allExecutions.filter(
        (ex) =>
          ex.workspaceId === activeWorkspace.id && (!workflowId || ex.workflowId === workflowId),
      ),
    [allExecutions, activeWorkspace.id, workflowId],
  );
}
