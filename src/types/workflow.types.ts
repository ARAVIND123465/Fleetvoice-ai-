import type { OperationalRegion } from './fleet.types';
import type { WorkflowEdge, WorkflowNode, WorkflowTriggerType } from './workflowNode.types';

export type WorkflowStatus = 'Draft' | 'Published' | 'Paused' | 'Archived';

export type WorkflowCategory =
  | 'Breakdown Recovery'
  | 'Shipment Delay'
  | 'Driver Check-In'
  | 'Warehouse Coordination'
  | 'Customer ETA'
  | 'Delivery Confirmation'
  | 'Cargo & Damage'
  | 'Compliance & Maintenance'
  | 'Approval & Escalation'
  | 'Custom';

export interface WorkflowTrigger {
  type: WorkflowTriggerType;
  region: OperationalRegion;
  eventFilter: string;
  schedulePreference: string;
  samplePayloadJson: string;
}

export interface WorkflowConfiguration {
  executionTimeoutSeconds: number;
  maxRetryAttempts: number;
  maxExecutionSteps: number;
  notifyOnFailure: boolean;
  requireApprovalForSensitiveActions: boolean;
  allowedRoles: string[];
  maxRunsPerHourDemo: number;
}

export interface WorkflowVersion {
  id: string;
  workflowId: string;
  versionNumber: number;
  status: 'Draft' | 'Published' | 'Archived';
  description: string;
  createdAt: string;
  createdBy: string;
  immutable: boolean;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
}

export interface WorkflowTemplate {
  id: string;
  name: string;
  description: string;
  category: WorkflowCategory;
  triggerType: WorkflowTriggerType;
  requiredNodes: string[];
  requiredIntegrations: string[];
  approvalRequirements: string[];
  expectedOperationalOutcome: string;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
}

export interface Workflow {
  id: string;
  workspaceId: string;
  name: string;
  description: string;
  category: WorkflowCategory;
  status: WorkflowStatus;
  region: Exclude<OperationalRegion, 'All Regions'>;
  trigger: WorkflowTrigger;
  associatedVoiceAgentId: string | null;
  associatedVoiceAgentName: string | null;
  currentVersionNumber: number;
  versions: WorkflowVersion[];
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  configuration: WorkflowConfiguration;
  simulatedExecutionCount: number;
  successRatePct: number;
  lastModified: string;
  createdBy: string;
}

export interface WorkflowValidationError {
  id: string;
  severity: 'error' | 'warning';
  code: string;
  nodeId?: string;
  edgeId?: string;
  message: string;
}

export interface WorkflowValidationResult {
  valid: boolean;
  errors: WorkflowValidationError[];
  warnings: WorkflowValidationError[];
  checkedAt: string;
}

export interface WorkflowVersionDiff {
  addedNodeIds: string[];
  removedNodeIds: string[];
  modifiedNodeIds: string[];
  addedEdgeCount: number;
  removedEdgeCount: number;
}
