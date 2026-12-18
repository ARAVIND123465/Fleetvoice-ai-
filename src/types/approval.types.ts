import type { OperationalRegion } from './fleet.types';
import type { OrganizationRole } from './workspace.types';

export type ApprovalCategory =
  | 'Replacement vehicle assignment'
  | 'Breakdown assistance dispatch'
  | 'Additional transportation expense'
  | 'Shipment rerouting'
  | 'Cargo transfer'
  | 'Customer ETA notification'
  | 'Delivery rescheduling'
  | 'Incident resolution'
  | 'Sensitive operational action';

export type ApprovalStatus =
  'Pending' | 'Approved' | 'Rejected' | 'Expired' | 'Cancelled' | 'Revision requested';

export interface ApprovalDecision {
  id: string;
  approvalId: string;
  decision: 'Approved' | 'Rejected' | 'Revision requested' | 'Reassigned' | 'Expired' | 'Cancelled';
  decidedBy: string;
  deciderRole: OrganizationRole;
  timestamp: string;
  reasonOrNote: string;
}

export interface ApprovalExecutionRecord {
  executionId: string;
  status: 'Not started' | 'Executing' | 'Completed (Simulated)' | 'Failed (Simulated)';
  executedAt: string | null;
  outcomeMessage: string;
}

export interface ApprovalRequest {
  id: string;
  workspaceId: string;
  region: Exclude<OperationalRegion, 'All Regions'>;
  category: ApprovalCategory;
  priority: 'Critical' | 'High' | 'Medium' | 'Low';
  title: string;
  description: string;
  relatedIncidentId: string;
  relatedShipmentId: string | null;
  relatedRecoveryPlanId: string | null;
  relatedConversationId: string | null;
  requestedAction: string;
  businessJustification: string;
  supportingRecords: string[];
  requestedBy: string;
  assignedApprover: string;
  allowedApproverRoles: OrganizationRole[];
  requestedTimestamp: string;
  deadlineTimestamp: string;
  remainingMinutesToDeadline: number;
  estimatedCostInr: number | null;
  operationalImpact: string;
  risksAndDependencies: string[];
  status: ApprovalStatus;
  decisions: ApprovalDecision[];
  executionRecord: ApprovalExecutionRecord;
}
