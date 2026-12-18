import type { WorkflowNodeKind, WorkflowTriggerType } from './workflowNode.types';

export type ExecutionStatus =
  'Queued' | 'Running' | 'Waiting' | 'Awaiting approval' | 'Completed' | 'Failed' | 'Cancelled';

export type NodeExecutionStatus =
  'Pending' | 'Running' | 'Completed' | 'Failed' | 'Skipped' | 'Awaiting approval' | 'Cancelled';

export interface ExecutionLog {
  id: string;
  timestamp: string;
  nodeId: string;
  nodeLabel: string;
  level: 'info' | 'warning' | 'error';
  message: string;
}

export interface NodeExecution {
  id: string;
  nodeId: string;
  nodeLabel: string;
  nodeKind: WorkflowNodeKind;
  status: NodeExecutionStatus;
  attempt: number;
  startedAt: string;
  durationMs: number;
  inputJson: string;
  outputJson: string;
  errorMessage?: string;
  approvalId?: string;
  toolExecutionId?: string;
}

export interface WorkflowExecution {
  id: string;
  workspaceId: string;
  workflowId: string;
  workflowName: string;
  workflowVersion: number;
  triggerType: WorkflowTriggerType;
  triggerPayloadJson: string;
  status: ExecutionStatus;
  startTime: string;
  endTime: string | null;
  durationMs: number;
  executedNodeCount: number;
  failedNodeCount: number;
  approvalStatus: 'Not required' | 'Pending' | 'Approved' | 'Rejected' | 'Expired';
  pendingApprovalNodeId: string | null;
  linkedApprovalId: string | null;
  linkedIncidentId: string | null;
  linkedShipmentId: string | null;
  nodeExecutions: NodeExecution[];
  logs: ExecutionLog[];
  isolatedTestRun: boolean;
  simulationOutcomeNote: string;
}
