export type ApprovalLifecycleStatus =
  | 'CREATED'
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'REVISION_REQUESTED'
  | 'EXPIRED'
  | 'CANCELLED'
  | 'INVALIDATED'
  | 'EXECUTING'
  | 'EXECUTED'
  | 'EXECUTION_FAILED';

export type ApprovalDecisionType = 'APPROVE' | 'REJECT' | 'REQUEST_REVISION';

export type ApprovalPriority = 'emergency' | 'high' | 'medium' | 'low';

export type EscalationStatus = 'none' | 'escalated' | 'acknowledged' | 'resolved';

export type ExecutionStatus =
  'not_started' | 'executing' | 'executed_simulation' | 'execution_failed' | 'blocked';

export type ReviewerRole =
  | 'organization_owner'
  | 'organization_admin'
  | 'fleet_operations_manager'
  | 'dispatcher'
  | 'incident_manager'
  | 'finance_approver'
  | 'security_reviewer'
  | 'platform_super_admin';

export interface BackendApprovalRequest {
  approval_id: string;
  session_id: string;
  thread_id: string;
  agent_run_id: string;
  incident_id: string | null;
  action_id: string;
  plan_id: string;
  plan_version: number;
  incident_version: number;
  action_type: string;
  action_description: string;
  validated_parameters: Record<string, unknown>;
  action_fingerprint: string;
  expected_impact: string;
  estimated_cost: number | null;
  required_permission: string;
  required_approver_role: ReviewerRole;
  priority: ApprovalPriority;
  status: ApprovalLifecycleStatus;
  requested_by: string;
  created_at: string;
  created_at_epoch: number;
  expires_at: string;
  expires_at_epoch: number;
  escalation_status: EscalationStatus;
  decision: ApprovalDecisionType | null;
  decision_reason: string | null;
  reviewed_by: string | null;
  reviewed_by_role: ReviewerRole | null;
  reviewed_at: string | null;
  execution_id: string | null;
  execution_status: ExecutionStatus;
  execution_result: Record<string, unknown> | null;
  workflow: string;
  language: string;
  safety_confirmed: boolean;
  simulation: boolean;
  version: number;
}

export interface ApprovalAuditEvent {
  event_id: string;
  event_type: string;
  actor_reference: string;
  timestamp: string;
  approval_id: string | null;
  action_id: string | null;
  previous_status: string | null;
  updated_status: string | null;
  correlation_id: string;
  summary: string;
  simulation: boolean;
}

export interface EscalationRecord {
  escalation_id: string;
  incident_id: string | null;
  approval_id: string | null;
  reason: string;
  priority: ApprovalPriority;
  target_role: ReviewerRole;
  created_at: string;
  status: 'open' | 'acknowledged' | 'resolved';
  simulation: boolean;
}

export interface ApprovalNotification {
  notification_id: string;
  event_type: string;
  approval_id: string | null;
  escalation_id: string | null;
  title: string;
  message: string;
  priority: ApprovalPriority;
  created_at: string;
  read: boolean;
  simulation: boolean;
}

export interface ApprovalListResponse {
  items: BackendApprovalRequest[];
  total: number;
  limit: number;
  offset: number;
  simulation: boolean;
}

export interface ApprovalStatisticsResponse {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  revision_requested: number;
  expired: number;
  cancelled: number;
  invalidated: number;
  executing: number;
  executed: number;
  execution_failed: number;
  escalated: number;
  simulation: boolean;
  notifications_count: number;
  audit_events_count: number;
}

export interface ApprovalTimelineResponse {
  approval_id: string;
  events: ApprovalAuditEvent[];
  escalations: EscalationRecord[];
  notifications: ApprovalNotification[];
  in_memory_warning: string;
}

export interface ApprovalDecisionResponse {
  approval: BackendApprovalRequest;
  resumed_workflow: boolean;
  execution_status: ExecutionStatus;
  voice_message: string;
  voice_language: string;
  simulation: boolean;
  disclaimer: string;
}

export interface DevReviewerSessionResponse {
  token: string;
  reviewer_id: string;
  display_name: string;
  role: ReviewerRole;
  permissions: string[];
  expires_at_epoch: number;
  warning: string;
}
