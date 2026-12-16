import type { TeamRole, VoiceLanguage } from '@/types/onboarding.types';

export type OrganizationRole = 'Organization Owner' | TeamRole;

export type SubscriptionPlan = 'Starter (Custom)' | 'Professional (Custom)' | 'Enterprise (Custom)';

export interface WorkspaceSummary {
  id: string;
  organizationName: string;
  workspaceName: string;
  workspaceSlug: string;
  initials: string;
  plan: SubscriptionPlan;
  region: string;
  vehicleCount: number;
  driverCount: number;
  defaultLanguage: VoiceLanguage;
  status: 'Operational' | 'Preview';
  isFromOnboarding?: boolean;
}

export interface SimulatedUserProfile {
  fullName: string;
  workEmail: string;
  initials: string;
  role: OrganizationRole;
  preferredLanguage: VoiceLanguage;
  compactDensity: boolean;
  desktopAlerts: boolean;
}
