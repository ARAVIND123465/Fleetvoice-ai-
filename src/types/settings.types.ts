import type { VoiceLanguage } from './onboarding.types';

export type ApprovalActionCategory =
  | 'Replacement vehicle assignment'
  | 'Roadside assistance request'
  | 'Recovery expense approval'
  | 'Shipment rerouting'
  | 'Cargo transfer'
  | 'Freight booking'
  | 'Customer notification'
  | 'Sensitive data access'
  | 'External integration write'
  | 'High-impact workflow execution';

export interface ApprovalStage {
  stageOrder: number;
  stageLabel: string;
  approverRoleId: string;
  approverRoleName: string;
  timeoutMinutes: number;
}

export interface ApprovalPolicy {
  id: string;
  workspaceId: string;
  policyName: string;
  actionCategory: ApprovalActionCategory;
  mode: 'Single-stage' | 'Multi-stage';
  stages: ApprovalStage[];
  applicableRegion: string;
  applicableDepartmentId: string | 'all';
  thresholdAmountLabel: string;
  timeoutMinutes: number;
  escalationRoleName: string;
  disallowSelfApproval: boolean;
  cannotBypassSafetyRestrictions: boolean;
  status: 'Active' | 'Paused';
}

export type SecurityControlStatus =
  'Configured in demo' | 'Not configured' | 'Planned backend capability' | 'Requires review';

export interface SecurityPolicy {
  id: string;
  workspaceId: string;
  controlKey:
    | 'mfa'
    | 'password_policy'
    | 'session_timeout'
    | 'login_notifications'
    | 'sso'
    | 'allowed_domains'
    | 'account_recovery'
    | 'integration_credentials'
    | 'data_export'
    | 'recording_access';
  title: string;
  description: string;
  status: SecurityControlStatus;
  preferenceSummary: string;
  backendRequirementNote: string;
}

export interface PasswordPolicyConfig {
  workspaceId: string;
  minLength: number;
  blockCommonPasswords: boolean;
  compromisedPasswordScreeningPref: boolean;
  maxFailedLoginAttempts: number;
  lockoutDurationMinutes: number;
  allowSelfServiceResetPreview: boolean;
  periodicExpiryDisabledByDefault: boolean;
}

export type MFAMethodKind =
  'Authenticator application' | 'Passkeys' | 'Recovery codes' | 'Organization SSO';

export interface MFAConfigPreview {
  workspaceId: string;
  organizationEnforcement:
    'Required for admins (Preview)' | 'Optional preview' | 'All members (Preview)';
  enrolledMethods: MFAMethodKind[];
  verificationStatusLabel: string;
  recoveryPreference: string;
}

export interface SessionPreview {
  id: string;
  workspaceId: string;
  memberId: string;
  deviceName: string;
  browser: string;
  os: string;
  approxDemoLocation: string;
  loginTimestampLabel: string;
  lastActivityLabel: string;
  status: 'Current Demo Session' | 'Active Demo Session' | 'Revoked (Simulated)';
}

export type SSOProviderKind =
  'Google Workspace' | 'Microsoft Entra ID' | 'Okta' | 'Custom SAML' | 'Custom OIDC';

export interface SSOConfiguration {
  id: string;
  workspaceId: string;
  provider: SSOProviderKind;
  organizationDomainPlaceholder: string;
  protocol: 'SAML 2.0' | 'OpenID Connect';
  status: 'Planned Blueprint' | 'Draft Configured (Simulated)' | 'Disabled';
  defaultRoleId: string;
  requireAdminApprovalForNewUsers: boolean;
}

export interface DataRetentionPolicy {
  id: string;
  workspaceId: string;
  datasetKey:
    | 'conversation_recordings'
    | 'transcripts'
    | 'operational_events'
    | 'integration_logs'
    | 'audit_logs'
    | 'documents';
  label: string;
  retentionDaysPreview: number;
  sensitiveFieldRedactionEnabled: boolean;
  restrictExportsToAuthorizedRoles: boolean;
  recordingAccessRestricted: boolean;
  deletionReviewRequired: boolean;
  backendEnforcementNote: string;
}

export type NotificationTopic =
  | 'Critical incidents'
  | 'Shipment delays'
  | 'Driver check-ins'
  | 'Vehicle breakdowns'
  | 'Approval requests'
  | 'Workflow failures'
  | 'Integration failures'
  | 'Billing alerts'
  | 'Team invitations'
  | 'Security activity';

export type NotificationChannelKey = 'inApp' | 'email' | 'sms' | 'whatsapp';

export interface NotificationPreference {
  id: string;
  workspaceId: string;
  topic: NotificationTopic;
  isMandatoryCritical: boolean;
  orgDefaultEnabled: boolean;
  inApp: boolean;
  email: boolean;
  sms: boolean;
  whatsapp: boolean;
}

export interface UserPreference {
  memberId: string;
  jobTitle: string;
  departmentName: string;
  preferredLanguage: VoiceLanguage;
  timeZone: string;
  dateFormat: 'DD/MM/YYYY' | 'YYYY-MM-DD' | 'MM/DD/YYYY';
  reducedMotionOverride: boolean;
  sidebarCollapsed: boolean;
}

export interface VoiceAIOrganizationDefaults {
  defaultLanguage: VoiceLanguage;
  enabledLanguages: VoiceLanguage[];
  defaultVoiceProviderPref: string;
  defaultSpeechProviderPref: string;
  defaultLlmProviderPref: string;
  defaultCallDurationLimitMinutes: number;
  operatingHours: string;
  humanEscalationPreference: string;
  recordingConsentNotice: string;
  conversationRetentionDays: number;
  requireApprovalForSensitiveActions: boolean;
}
