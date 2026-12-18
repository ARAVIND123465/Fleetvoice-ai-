import { createContext, useContext } from 'react';
import type { NodeExecutionStatus } from '@/types/workflowExecution.types';

export interface WorkflowCanvasStatusValue {
  invalidNodeIds: ReadonlySet<string>;
  nodeExecutionStatusMap: Readonly<Record<string, NodeExecutionStatus>>;
  reducedMotion: boolean;
}

export const WorkflowCanvasStatusContext = createContext<WorkflowCanvasStatusValue>({
  invalidNodeIds: new Set<string>(),
  nodeExecutionStatusMap: {},
  reducedMotion: false,
});

export function useWorkflowCanvasStatus(): WorkflowCanvasStatusValue {
  return useContext(WorkflowCanvasStatusContext);
}
