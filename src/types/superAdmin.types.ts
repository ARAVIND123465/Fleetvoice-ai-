export type PlatformRole =
  | 'Platform Super Admin'
  | 'Platform Operations Admin'
  | 'Billing Operations Admin'
  | 'Support Engineer'
  | 'Trust & Safety Reviewer'
  | 'Read-Only Platform Analyst';

export type PlatformPermissionId =
  | 'platform.dashboard.view'
  | 'platform.orgs.view'
  | 'platform.orgs.manage'
  | 'platform.orgs.suspend'
  | 'platform.users.view'
  | 'platform.users.manage'
  | 'platform.subscriptions.view'
  | 'platform.subscriptions.manage'
  | 'platform.plans.manage'
  | 'platform.billing.view'
  | 'platform.billing.manage'
  | 'platform.usage.view'
  | 'platform.voice_ai.view'
  | 'platform.workflows.view'
  | 'platform.integrations.view'
  | 'platform.integrations.manage'
  | 'platform.models.view'
  | 'platform.models.manage'
  | 'platform.support.view'
  | 'platform.support.manage'
  | 'platform.health.view'
  | 'platform.incidents.view'
  | 'platform.incidents.manage'
  | 'platform.feature_flags.manage'
  | 'platform.announcements.manage'
  | 'platform.audit.view'
  | 'platform.security.view'
  | 'platform.settings.manage';

export interface PlatformAdminSession {
  id: string;
  name: string;
  email: string;
  role: PlatformRole;
  initials: string;
}

export interface PlatformOrganization {
  id: string;
  workspaceId: string;
  name: string;
  industry: string;
  region: string;
  country: string;
  ownerEmail: string;
  planTier: 'Starter (Custom)' | 'Professional (Custom)' | 'Enterprise (Custom)';
  subscriptionStatus: 'Active' | 'Trial' | 'Past Due' | 'Suspended' | 'Cancelled';
  lifecycleStatus: 'Active' | 'Trial' | 'Suspended' | 'Archived';
  vehicleCount: number;
  driverCount: number;
  activeAgents: number;
  monthlyCallVolume: number;
  estMonthlyRevenueUsd: number;
  estMonthlyPlatformCostUsd: number;
  openSupportTickets: number;
  suspensionReason?: string;
  suspendedAtLabel?: string;
  createdAtLabel: string;
  healthScore: number;
  tenantPrivacyNotice: string;
}

export interface PlatformUser {
  id: string;
  name: string;
  email: string;
  organizationId: string;
  organizationName: string;
  roleLabel: string;
  accountStatus: 'Active' | 'Invited' | 'Suspended' | 'Locked';
  mfaPreviewEnabled: boolean;
  lastSimulatedLoginLabel: string;
  lockoutReason?: string;
}

export interface PlatformSubscriptionRecord {
  id: string;
  organizationId: string;
  organizationName: string;
  planName: 'Starter (Custom)' | 'Professional (Custom)' | 'Enterprise (Custom)';
  versionTag: string;
  billingCycle: 'Monthly' | 'Annual' | 'Custom';
  status: 'Active' | 'Trial' | 'Past Due' | 'Suspended' | 'Cancelled';
  mrrUsd: number;
  renewalDateLabel: string;
  usagePct: number;
  entitlementSummary: string;
}

export interface PlanVersionConfig {
  id: string;
  tierName: 'Starter (Custom)' | 'Professional (Custom)' | 'Enterprise (Custom)';
  versionTag: string;
  isPublished: boolean;
  pricingDisplayLabel: string;
  voiceMinutesAllowance: number;
  workflowRunsAllowance: number;
  vehicleLimit: number;
  seatLimit: number;
  enabledModules: string[];
  updatedLabel: string;
}

export interface PlatformInvoiceSummary {
  id: string;
  organizationId: string;
  organizationName: string;
  periodLabel: string;
  amountUsd: number;
  status: 'Paid' | 'Pending' | 'Past Due' | 'Voided';
  issuedLabel: string;
}

export interface PlatformServiceHealth {
  id: string;
  serviceName: string;
  category:
    | 'Voice Pipeline'
    | 'API Gateway'
    | 'Database'
    | 'Queue Workers'
    | 'Webhook Delivery'
    | 'Storage & Indexing'
    | 'Telemetry';
  status: 'Healthy' | 'Degraded' | 'Outage' | 'Simulated';
  uptimePctLabel: string;
  latencyP95Ms: number;
  errorRatePct: number;
  incidentNote?: string;
}

export interface PlatformIncident {
  id: string;
  title: string;
  severity: 'Critical' | 'High' | 'Medium' | 'Low';
  status: 'Investigating' | 'Identified' | 'Monitoring' | 'Resolved';
  affectedServices: string[];
  impactedOrgsCount: number;
  isPlatformWide: true;
  startedLabel: string;
  mitigationSummary: string;
}

export interface SupportTicket {
  id: string;
  subject: string;
  organizationId: string;
  organizationName: string;
  category:
    'Voice Quality' | 'Billing & Plans' | 'Connector Webhook' | 'Access & RBAC' | 'Feature Inquiry';
  priority: 'Critical' | 'High' | 'Medium' | 'Low';
  status: 'Open' | 'In Progress' | 'Escalated' | 'Resolved';
  assignedEngineer: string;
  createdLabel: string;
  updatedLabel: string;
  redactedSummary: string;
  customerDataAccessGranted: false;
  resolutionNote?: string;
}

export interface FeatureFlag {
  key: string;
  name: string;
  description: string;
  category: 'Voice AI' | 'Workflows' | 'Integrations' | 'Governance' | 'Experimental';
  enabledGlobally: boolean;
  rolloutPercentage: number;
  targetOrganizationIds: string[];
  note: string;
}

export interface PlatformAnnouncement {
  id: string;
  title: string;
  body: string;
  audience: 'All Workspaces' | 'Professional & Enterprise' | 'Trial Workspaces';
  severity: 'Info' | 'Maintenance' | 'Important';
  status: 'Draft' | 'Scheduled' | 'Published' | 'Archived';
  publishedAtLabel?: string;
}

export interface AIModelConfig {
  id: string;
  provider: string;
  modelName: string;
  capability: 'STT' | 'LLM Routing' | 'TTS' | 'Embeddings';
  status: 'Enabled' | 'Standby' | 'Deprecated';
  avgLatencyMs: number;
  estCostPer1kTokensUsd: number;
  supportedLanguages: string[];
}

export interface PlatformConnectorMonitor {
  id: string;
  connectorType: string;
  activeTenants: number;
  errorRatePct: number;
  avgLatencyMs: number;
  health: 'Healthy' | 'Degraded' | 'Outage';
}

export interface PlatformAuditEvent {
  readonly id: string;
  readonly actorName: string;
  readonly actorRole: PlatformRole;
  readonly category:
    | 'Tenant Lifecycle'
    | 'Billing & Plans'
    | 'Feature Flags'
    | 'Support'
    | 'Security'
    | 'Platform Settings';
  readonly actionType: string;
  readonly targetType: string;
  readonly targetId: string;
  readonly reason: string;
  readonly outcome: 'Succeeded' | 'Denied' | 'Simulated';
  readonly timestampLabel: string;
}

export interface PlatformSettingsState {
  simulationModeBannerVisible: boolean;
  requireSuspensionReason: boolean;
  requireFeatureFlagAuditNote: boolean;
  enforceMfaForPlatformAdminsPreview: boolean;
  defaultLogRetentionDays: number;
  maintenanceWindowBanner: string;
}
