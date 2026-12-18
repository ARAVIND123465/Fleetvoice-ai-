import type { VoiceLanguage } from './onboarding.types';
import type { ResourceAccessScopeType } from './permission.types';
import type { OrganizationRole } from './workspace.types';

export type MemberStatus = 'Active' | 'Invited' | 'Suspended' | 'Deactivated';

export interface MemberRoleAssignment {
  id: string;
  workspaceId: string;
  memberId: string;
  roleId: string;
  assignedByName: string;
  assignedAtLabel: string;
}

export interface OrganizationMember {
  id: string;
  userId: string;
  organizationId: string;
  workspaceId: string;
  fullName: string;
  initials: string;
  demoEmail: string;
  jobTitle: string;
  primaryRoleId: string;
  mappedSessionRole: OrganizationRole;
  departmentId: string;
  branchIds: string[];
  primaryBranchId: string;
  assignedRegions: string[];
  scopeType: ResourceAccessScopeType;
  preferredLanguage: VoiceLanguage;
  status: MemberStatus;
  joinedDateIso: string;
  lastSimulatedActivity: string;
  isMfaSimulatedEnabled: boolean;
  operationalResponsibilities: string[];
}

export type InvitationStatus = 'Pending' | 'Accepted' | 'Expired' | 'Revoked';

export interface TeamInvitationRecord {
  id: string;
  workspaceId: string;
  organizationId: string;
  inviteeName: string;
  demoWorkEmail: string;
  roleId: string;
  roleName: string;
  departmentId: string;
  branchId: string;
  invitedByName: string;
  personalMessage?: string;
  expiryDays: number;
  createdTimestampLabel: string;
  expiryTimestampIso: string;
  status: InvitationStatus;
}
