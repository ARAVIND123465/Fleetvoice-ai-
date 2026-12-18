import type { Branch, Department } from '@/types/organization.types';
import type { RoleDefinition } from '@/types/permission.types';
import type { ApprovalPolicy } from '@/types/settings.types';
import type { OrganizationMember, TeamInvitationRecord } from '@/types/team.types';

export function isOrganizationOwnerRole(roleId: string): boolean {
  return roleId === 'ROLE-OWNER';
}

export function checkCanSuspendOrRemoveMember(
  workspaceMembers: ReadonlyArray<OrganizationMember>,
  targetMemberId: string,
  actionDescription: 'suspend' | 'remove' | 'demote',
): { allowed: boolean; reason?: string } {
  const target = workspaceMembers.find((m) => m.id === targetMemberId);
  if (!target) return { allowed: false, reason: 'Member record not found in active workspace.' };

  if (isOrganizationOwnerRole(target.primaryRoleId) && target.status === 'Active') {
    const activeOwners = workspaceMembers.filter(
      (m) => isOrganizationOwnerRole(m.primaryRoleId) && m.status === 'Active',
    );
    if (activeOwners.length <= 1) {
      return {
        allowed: false,
        reason: `Cannot ${actionDescription} the last active Organization Owner. Transfer simulated ownership first so at least one active owner remains.`,
      };
    }
  }
  return { allowed: true };
}

export function checkCanArchiveDepartment(params: {
  members: ReadonlyArray<OrganizationMember>;
  policies: ReadonlyArray<ApprovalPolicy>;
  departmentId: string;
}): { allowed: boolean; reason?: string } {
  const assignedMembers = params.members.filter(
    (m) => m.departmentId === params.departmentId && m.status !== 'Deactivated',
  );
  const referencingPolicies = params.policies.filter(
    (p) => p.applicableDepartmentId === params.departmentId && p.status === 'Active',
  );

  if (assignedMembers.length > 0 || referencingPolicies.length > 0) {
    return {
      allowed: false,
      reason: `Department still has ${assignedMembers.length} active/pending member(s) and ${referencingPolicies.length} active approval policy link(s). Transfer or reassign them before archiving.`,
    };
  }
  return { allowed: true };
}

export function checkCanDeleteCustomRole(params: {
  roles: ReadonlyArray<RoleDefinition>;
  members: ReadonlyArray<OrganizationMember>;
  invitations: ReadonlyArray<TeamInvitationRecord>;
  roleId: string;
}): { allowed: boolean; reason?: string } {
  const targetRole = params.roles.find((r) => r.id === params.roleId);
  if (!targetRole) return { allowed: false, reason: 'Role definition not found.' };
  if (targetRole.isProtected || targetRole.roleType === 'System-defined') {
    return {
      allowed: false,
      reason: `"${targetRole.name}" is a protected system role and cannot be modified or deleted.`,
    };
  }

  const assignedMemberCount = params.members.filter(
    (m) => m.primaryRoleId === params.roleId,
  ).length;
  const pendingInviteCount = params.invitations.filter(
    (i) => i.roleId === params.roleId && i.status === 'Pending',
  ).length;

  if (assignedMemberCount > 0 || pendingInviteCount > 0) {
    return {
      allowed: false,
      reason: `Role is currently referenced by ${assignedMemberCount} member(s) and ${pendingInviteCount} pending invitation(s). Reassign them before deleting.`,
    };
  }
  return { allowed: true };
}

export function validateTeamInvitation(params: {
  email: string;
  workspaceMembers: ReadonlyArray<OrganizationMember>;
  workspaceInvitations: ReadonlyArray<TeamInvitationRecord>;
  maxTeamMembers: number | null;
}): { valid: boolean; error?: string } {
  const normalized = params.email.trim().toLowerCase();

  const existingMember = params.workspaceMembers.find(
    (m) => m.demoEmail.trim().toLowerCase() === normalized && m.status !== 'Deactivated',
  );
  if (existingMember) {
    return {
      valid: false,
      error: `${normalized} already belongs to an active/suspended workspace member (${existingMember.fullName}).`,
    };
  }

  const duplicatePending = params.workspaceInvitations.find(
    (inv) => inv.demoWorkEmail.trim().toLowerCase() === normalized && inv.status === 'Pending',
  );
  if (duplicatePending) {
    return {
      valid: false,
      error: `A pending invitation already exists for ${normalized}.`,
    };
  }

  if (params.maxTeamMembers !== null) {
    const occupiedSeats =
      params.workspaceMembers.filter((m) => m.status !== 'Deactivated').length +
      params.workspaceInvitations.filter((i) => i.status === 'Pending').length;
    if (occupiedSeats >= params.maxTeamMembers) {
      return {
        valid: false,
        error: `Workspace team allowance preview (${params.maxTeamMembers} seats) reached. Upgrade plan preview or revoke an unused invitation.`,
      };
    }
  }

  return { valid: true };
}

function escapeCsvCell(value: string | number | undefined): string {
  const str = value === undefined ? '' : String(value);
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function exportMembersToSanitizedCsv(params: {
  members: ReadonlyArray<OrganizationMember>;
  roles: ReadonlyArray<RoleDefinition>;
  departments: ReadonlyArray<Department>;
  branches: ReadonlyArray<Branch>;
}): string {
  const roleMap = new Map(params.roles.map((r) => [r.id, r.name]));
  const deptMap = new Map(params.departments.map((d) => [d.id, d.name]));
  const branchMap = new Map(params.branches.map((b) => [b.id, b.name]));

  const headers = [
    'Member ID',
    'Employee Name',
    'Demo Email',
    'Role',
    'Department',
    'Primary Branch',
    'Access Scope',
    'Status',
    'Joined Date',
  ];

  const rows = params.members.map((m) =>
    [
      m.id,
      m.fullName,
      m.demoEmail,
      roleMap.get(m.primaryRoleId) ?? m.mappedSessionRole,
      deptMap.get(m.departmentId) ?? m.departmentId,
      branchMap.get(m.primaryBranchId) ?? m.primaryBranchId,
      m.scopeType,
      m.status,
      m.joinedDateIso,
    ]
      .map(escapeCsvCell)
      .join(','),
  );

  return [headers.join(','), ...rows].join('\n');
}
