import type { OrganizationRole } from './workspace.types';

export type PermissionCategory =
  | 'Organization'
  | 'Team'
  | 'Roles'
  | 'Fleet'
  | 'Drivers'
  | 'Shipments'
  | 'Voice AI'
  | 'Conversations'
  | 'Incidents'
  | 'Approvals'
  | 'Workflows'
  | 'Knowledge Base'
  | 'Integrations'
  | 'Analytics'
  | 'Billing'
  | 'Audit'
  | 'Security';

export type PermissionId =
  // Organization
  | 'organization.view'
  | 'organization.update'
  // Team
  | 'team.view'
  | 'team.invite'
  | 'team.update'
  | 'team.suspend'
  | 'team.remove'
  // Roles
  | 'roles.view'
  | 'roles.create'
  | 'roles.update'
  | 'roles.assign'
  | 'roles.delete'
  // Fleet
  | 'fleet.view'
  | 'fleet.create'
  | 'fleet.update'
  | 'fleet.assign'
  | 'fleet.archive'
  // Drivers
  | 'drivers.view'
  | 'drivers.create'
  | 'drivers.update'
  | 'drivers.assign'
  // Shipments
  | 'shipments.view'
  | 'shipments.create'
  | 'shipments.update'
  | 'shipments.assign'
  // Voice AI
  | 'voice_agents.view'
  | 'voice_agents.create'
  | 'voice_agents.update'
  | 'voice_agents.test'
  | 'voice_agents.publish'
  | 'voice_agents.pause'
  // Conversations
  | 'conversations.view'
  | 'conversations.review'
  | 'conversations.takeover'
  | 'conversations.recordings.view'
  // Incidents
  | 'incidents.view'
  | 'incidents.create'
  | 'incidents.update'
  | 'incidents.assign'
  | 'incidents.resolve'
  // Approvals
  | 'approvals.view'
  | 'approvals.request'
  | 'approvals.decide'
  // Workflows
  | 'workflows.view'
  | 'workflows.create'
  | 'workflows.update'
  | 'workflows.test'
  | 'workflows.publish'
  // Knowledge Base
  | 'knowledge.view'
  | 'knowledge.create'
  | 'knowledge.update'
  | 'knowledge.review'
  | 'knowledge.publish'
  // Integrations
  | 'integrations.view'
  | 'integrations.configure'
  | 'integrations.manage_permissions'
  | 'integrations.disconnect'
  // Analytics
  | 'analytics.view'
  | 'analytics.export'
  // Billing
  | 'billing.view'
  | 'billing.manage'
  | 'billing.invoices.view'
  | 'billing.export'
  // Audit
  | 'audit.view'
  | 'audit.export'
  | 'audit.security.view'
  | 'audit.review'
  | 'audit.governance.manage'
  // Security
  | 'security.view'
  | 'security.manage';

export type PredefinedOrganizationRoleName =
  | 'Organization Owner'
  | 'Organization Administrator'
  | 'Operations Manager'
  | 'Fleet Manager'
  | 'Dispatcher'
  | 'Voice AI Manager'
  | 'Analyst'
  | 'Billing Administrator'
  | 'Finance Viewer'
  | 'Viewer';

export interface PermissionDefinition {
  id: PermissionId;
  category: PermissionCategory;
  label: string;
  description: string;
  isSensitive: boolean;
  requiresApprovalNote?: boolean;
  dependencies?: PermissionId[];
}

export type RoleType = 'System-defined' | 'Organization-defined';

export type ResourceAccessScopeType =
  | 'Organization-wide'
  | 'Assigned branch'
  | 'Assigned region'
  | 'Assigned department'
  | 'Explicitly assigned resources';

export interface ResourceAccessScope {
  id: string;
  workspaceId: string;
  memberId: string;
  scopeType: ResourceAccessScopeType;
  allowedBranchIds: string[];
  allowedRegions: string[];
  allowedDepartmentIds: string[];
  explicitResourceIds: string[];
}

export interface RolePermission {
  roleId: string;
  permissionId: PermissionId;
  restrictedByScope?: boolean;
  approvalRequired?: boolean;
}

export interface RoleDefinition {
  id: string;
  workspaceId: string | 'system';
  name: string;
  mappedSessionRole: OrganizationRole;
  description: string;
  roleType: RoleType;
  isProtected: boolean;
  isApprovalAuthority: boolean;
  permissions: PermissionId[];
  defaultScopeType: ResourceAccessScopeType;
  allowedModules: PermissionCategory[];
  sensitiveActionRestrictions: string[];
  createdAtLabel: string;
  lastModifiedLabel: string;
}

export interface EffectivePermissionEntry {
  permissionId: PermissionId;
  status: 'Allowed' | 'Restricted by scope' | 'Approval required' | 'Not allowed';
  sourceLabel: string;
  restrictionReason?: string;
}

export interface EffectivePermissionResolution {
  memberId: string;
  memberName: string;
  roleIds: string[];
  roleNames: string[];
  entries: EffectivePermissionEntry[];
  allowedSet: Set<PermissionId>;
  scopeSummary: string;
  approvalAuthoritySummary: string;
  restrictedActions: string[];
  safetyPrecedenceNotice: string;
}

export const PLATFORM_SUPER_ADMIN_ISOLATION = {
  roleName: 'Platform Super Admin (Out of Organization Scope)',
  canBeAssignedByOrganizationAdmin: false,
  note: 'Platform Super Admin permissions live strictly outside organization tenant administration and cannot be viewed, duplicated, or granted here.',
} as const;
