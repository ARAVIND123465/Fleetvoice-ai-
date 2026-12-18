import type { IndustryType, VoiceLanguage } from './onboarding.types';
import type { VoiceAIOrganizationDefaults } from './settings.types';

export interface Organization {
  id: string;
  workspaceId: string;
  name: string;
  workspaceDisplayName: string;
  workspaceSlug: string;
  industry: IndustryType;
  companySize: string;
  country: string;
  state: string;
  city: string;
  timeZone: string;
  defaultLanguage: VoiceLanguage;
}

export interface Department {
  id: string;
  workspaceId: string;
  name: string;
  description: string;
  managerMemberId: string | null;
  branchId: string;
  status: 'Active' | 'Archived';
  createdAtLabel: string;
}

export interface Branch {
  id: string;
  workspaceId: string;
  name: string;
  region: string;
  demoAddress: string;
  timeZone: string;
  managerMemberId: string | null;
  departmentIds: string[];
  linkedWarehouseIds: string[];
  operationalRegions: string[];
  status: 'Operational' | 'Standby' | 'Archived';
}

export interface OrganizationSettings {
  workspaceId: string;
  organizationId: string;
  organizationName: string;
  workspaceDisplayName: string;
  workspaceSlug: string;
  industry: IndustryType;
  companySize: string;
  demoBusinessEmail: string;
  demoBusinessPhone: string;
  website: string;
  country: string;
  state: string;
  city: string;
  timeZone: string;
  defaultLanguage: VoiceLanguage;
  description: string;
  logoPreviewDataUrl: string | null;
  logoFileName: string | null;
  voiceAIDefaults: VoiceAIOrganizationDefaults;
}

export interface WorkspaceSettings {
  workspaceId: string;
  workspaceName: string;
  workspaceDescription: string;
  defaultLandingPage:
    '/app/dashboard' | '/app/live-calls' | '/app/incidents' | '/app/shipments' | '/app/analytics';
  defaultOperationalRegion: string;
  defaultTimeZone: string;
  dateFormat: 'DD/MM/YYYY' | 'YYYY-MM-DD' | 'MM/DD/YYYY';
  timeFormat: '24-hour' | '12-hour';
  weightUnit: 'kg' | 'tonnes' | 'lbs';
  distanceUnit: 'km' | 'miles';
  currencyPreference: 'INR' | 'USD' | 'EUR' | 'GBP';
  defaultLanguage: VoiceLanguage;
  desktopBannerAlerts: boolean;
}

export type AdministrativeActionType =
  | 'member.invited'
  | 'invitation.revoked'
  | 'member.activated'
  | 'member.suspended'
  | 'member.removed'
  | 'role.created'
  | 'role.updated'
  | 'role.assigned'
  | 'permission.changed'
  | 'department.created'
  | 'department.archived'
  | 'branch.updated'
  | 'organization.settings_changed'
  | 'approval_policy.updated'
  | 'security.preference_changed'
  | 'ownership.transfer_simulated';

export interface AdministrativeActivityEvent {
  id: string;
  workspaceId: string;
  actorId: string;
  actorName: string;
  actionType: AdministrativeActionType;
  targetEntity: string;
  timestampIso: string;
  previousValueSummary: string;
  updatedValueSummary: string;
  outcome: 'Succeeded (Simulated)' | 'Blocked by Guardrail';
}

export interface OwnershipTransferPreview {
  id: string;
  workspaceId: string;
  fromMemberId: string;
  fromMemberName: string;
  toMemberId: string;
  toMemberName: string;
  timestampLabel: string;
  notes: string;
}
