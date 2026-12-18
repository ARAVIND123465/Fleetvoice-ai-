export type AuditActorType =
  'Human user' | 'Voice agent' | 'Workflow' | 'Integration' | 'System' | 'Platform administrator';

export type AuditEventOutcome =
  'Succeeded' | 'Failed' | 'Denied' | 'Pending' | 'Cancelled' | 'Simulated';

export type AuditEventCategory =
  | 'Authentication'
  | 'Organization Administration'
  | 'Fleet Operations'
  | 'Shipment Operations'
  | 'Voice AI'
  | 'Incident Management'
  | 'Workflow Automation'
  | 'Knowledge Base'
  | 'Integrations'
  | 'Billing'
  | 'Approvals'
  | 'Security'
  | 'Data Access';

export type AuditSeverity = 'Info' | 'Low' | 'Medium' | 'High' | 'Critical';

export type AuditCorrelatedStage = 'Proposed' | 'Approved' | 'Executed' | 'Verified' | 'Recorded';

export interface AuditEvent {
  readonly id: string;
  readonly workspaceId: string;
  readonly organizationId: string;
  readonly actorId: string;
  readonly actorType: AuditActorType;
  readonly actorDisplayName: string;
  readonly actorRole: string;
  readonly eventCategory: AuditEventCategory;
  readonly actionType: string;
  readonly moduleLabel: string;
  readonly targetEntityType: string;
  readonly targetEntityId: string;
  readonly targetRoute?: string;
  readonly region?: string;
  readonly eventTimestampIso: string;
  readonly eventTimestampLabel: string;
  readonly eventSource: string;
  readonly outcome: AuditEventOutcome;
  readonly severity: AuditSeverity;
  readonly previousValueSummary: string;
  readonly updatedValueSummary: string;
  readonly beforeFields?: Readonly<Record<string, string>>;
  readonly afterFields?: Readonly<Record<string, string>>;
  readonly correlationId: string;
  readonly correlatedStage?: AuditCorrelatedStage;
  readonly relatedRequestId?: string;
  readonly relatedWorkflowExecutionId?: string;
  readonly relatedConversationId?: string;
  readonly relatedApprovalId?: string;
  readonly sanitizedMetadata: Readonly<Record<string, string>>;
  readonly idempotencyKey: string;
  readonly requiresReview?: boolean;
}

export interface AuditReviewNote {
  id: string;
  eventId: string;
  workspaceId: string;
  authorName: string;
  authorRole: string;
  note: string;
  createdTimestampLabel: string;
}

export interface AuditGovernanceSettings {
  workspaceId: string;
  auditRetentionDays: number;
  conversationRetentionDays: number;
  redactSensitiveFields: boolean;
  restrictExportsToAuthorizedRoles: boolean;
  requireApprovalForBulkExports: boolean;
  restrictRecordingAccess: boolean;
  enableAdminSecurityReview: boolean;
  enableIncidentReviewPolicy: boolean;
}

export interface AuditFilterPreset {
  id: string;
  name: string;
  category: 'All' | AuditEventCategory;
  outcome: 'All' | AuditEventOutcome;
  severity: 'All' | AuditSeverity;
  search: string;
}

export interface FieldDiffRow {
  field: string;
  kind: 'added' | 'removed' | 'modified' | 'unchanged';
  beforeValue: string;
  afterValue: string;
}
