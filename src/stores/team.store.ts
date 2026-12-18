import { create } from 'zustand';
import {
  INITIAL_BRANCHES,
  INITIAL_DEPARTMENTS,
  INITIAL_TEAM_INVITATIONS,
  INITIAL_TEAM_MEMBERS,
} from '@/data/administration.mock';
import type { SingleInvitationValues } from '@/schemas/invitation.schema';
import type { BranchFormValues, DepartmentFormValues } from '@/schemas/organization.schema';
import {
  checkCanArchiveDepartment,
  checkCanDeleteCustomRole,
  checkCanSuspendOrRemoveMember,
  validateTeamInvitation,
} from '@/services/mockTeam.service';
import type { Branch, Department, OwnershipTransferPreview } from '@/types/organization.types';
import type { ResourceAccessScopeType, RoleDefinition } from '@/types/permission.types';
import type { OrganizationMember, TeamInvitationRecord } from '@/types/team.types';
import { useNotificationsStore } from './notifications.store';
import { useOrganizationStore } from './organization.store';
import { usePermissionsStore } from './permissions.store';

function cloneMembers(): OrganizationMember[] {
  return INITIAL_TEAM_MEMBERS.map((m) => ({
    ...m,
    branchIds: [...m.branchIds],
    assignedRegions: [...m.assignedRegions],
    operationalResponsibilities: [...m.operationalResponsibilities],
  }));
}

function cloneInvitations(): TeamInvitationRecord[] {
  return INITIAL_TEAM_INVITATIONS.map((i) => ({ ...i }));
}

function cloneDepartments(): Department[] {
  return INITIAL_DEPARTMENTS.map((d) => ({ ...d }));
}

function cloneBranches(): Branch[] {
  return INITIAL_BRANCHES.map((b) => ({
    ...b,
    departmentIds: [...b.departmentIds],
    linkedWarehouseIds: [...b.linkedWarehouseIds],
    operationalRegions: [...b.operationalRegions],
  }));
}

function buildInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'TM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
}

export interface TeamStoreState {
  members: OrganizationMember[];
  invitations: TeamInvitationRecord[];
  departments: Department[];
  branches: Branch[];

  inviteMember: (params: {
    workspaceId: string;
    organizationId: string;
    values: SingleInvitationValues;
    role: RoleDefinition;
    invitedByName: string;
    maxTeamMembers: number | null;
  }) => { ok: boolean; invitation?: TeamInvitationRecord; error?: string };

  resendInvitation: (invitationId: string, actorName: string) => void;
  revokeInvitation: (invitationId: string, actorName: string) => void;
  changeInvitationRole: (invitationId: string, newRole: RoleDefinition, actorName: string) => void;
  acceptSimulatedInvitation: (invitationId: string) => {
    ok: boolean;
    member?: OrganizationMember;
    error?: string;
  };

  updateMemberAssignment: (params: {
    memberId: string;
    roleId?: string;
    mappedSessionRole?: OrganizationMember['mappedSessionRole'];
    departmentId?: string;
    primaryBranchId?: string;
    scopeType?: ResourceAccessScopeType;
    assignedRegions?: string[];
    actorName: string;
  }) => { ok: boolean; error?: string };

  suspendMember: (memberId: string, actorName: string) => { ok: boolean; error?: string };
  reactivateMember: (memberId: string, actorName: string) => void;
  removeMember: (memberId: string, actorName: string) => { ok: boolean; error?: string };

  createDepartment: (
    workspaceId: string,
    values: DepartmentFormValues,
    actorName: string,
  ) => Department;
  updateDepartment: (departmentId: string, values: DepartmentFormValues, actorName: string) => void;
  archiveDepartment: (departmentId: string, actorName: string) => { ok: boolean; error?: string };
  transferMembersToDepartment: (
    fromDepartmentId: string,
    toDepartmentId: string,
    actorName: string,
  ) => void;

  createBranch: (workspaceId: string, values: BranchFormValues, actorName: string) => Branch;
  updateBranch: (branchId: string, values: BranchFormValues, actorName: string) => void;
  archiveBranch: (branchId: string, actorName: string) => void;

  deleteUnusedCustomRole: (roleId: string, actorName: string) => { ok: boolean; error?: string };

  executeSimulatedOwnershipTransfer: (params: {
    workspaceId: string;
    fromMemberId: string;
    toMemberId: string;
  }) => { ok: boolean; error?: string };

  resetTeamStore: () => void;
}

export const useTeamStore = create<TeamStoreState>((set, get) => ({
  members: cloneMembers(),
  invitations: cloneInvitations(),
  departments: cloneDepartments(),
  branches: cloneBranches(),

  inviteMember: ({ workspaceId, organizationId, values, role, invitedByName, maxTeamMembers }) => {
    const wsMembers = get().members.filter((m) => m.workspaceId === workspaceId);
    const wsInvites = get().invitations.filter((i) => i.workspaceId === workspaceId);

    const validation = validateTeamInvitation({
      email: values.demoWorkEmail,
      workspaceMembers: wsMembers,
      workspaceInvitations: wsInvites,
      maxTeamMembers,
    });

    if (!validation.valid) {
      return { ok: false, error: validation.error };
    }

    const expiryDate = new Date(Date.now() + values.expiryDays * 86_400_000)
      .toISOString()
      .slice(0, 10);

    const inv: TeamInvitationRecord = {
      id: `INV-TM-${Date.now().toString().slice(-4)}`,
      workspaceId,
      organizationId,
      inviteeName: values.inviteeName,
      demoWorkEmail: values.demoWorkEmail.trim().toLowerCase(),
      roleId: role.id,
      roleName: role.name,
      departmentId: values.departmentId,
      branchId: values.branchId,
      invitedByName,
      personalMessage: values.personalMessage,
      expiryDays: values.expiryDays,
      createdTimestampLabel: 'Just now (Simulated)',
      expiryTimestampIso: expiryDate,
      status: 'Pending',
    };

    set((state) => ({
      invitations: [inv, ...state.invitations],
    }));

    useOrganizationStore.getState().recordAdminActivity({
      workspaceId,
      actorId: 'CURRENT-SESSION',
      actorName: invitedByName,
      actionType: 'member.invited',
      targetEntity: `${inv.inviteeName} (${inv.demoWorkEmail})`,
      previousValueSummary: 'Not in workspace',
      updatedValueSummary: `Invited as ${role.name} · Branch ${values.branchId}`,
    });

    useNotificationsStore.getState().addNotification({
      id: `notif-inv-${Date.now().toString().slice(-4)}`,
      workspaceId,
      category: 'System',
      title: `Team invitation created (Sim) · ${inv.inviteeName}`,
      message: `Prepared invitation for ${role.name}. Zero live email sent.`,
      timestampLabel: 'Just now',
      read: false,
      targetRoute: '/app/team/invitations',
      severity: 'powder',
    });

    return { ok: true, invitation: inv };
  },

  resendInvitation: (invitationId, actorName) => {
    const inv = get().invitations.find((i) => i.id === invitationId);
    if (!inv) return;
    const nextExpiry = new Date(Date.now() + inv.expiryDays * 86_400_000)
      .toISOString()
      .slice(0, 10);

    set((state) => ({
      invitations: state.invitations.map((i) =>
        i.id === invitationId
          ? {
              ...i,
              status: 'Pending',
              createdTimestampLabel: 'Resent just now (Simulated)',
              expiryTimestampIso: nextExpiry,
            }
          : i,
      ),
    }));

    useOrganizationStore.getState().recordAdminActivity({
      workspaceId: inv.workspaceId,
      actorId: 'CURRENT-SESSION',
      actorName,
      actionType: 'member.invited',
      targetEntity: `${inv.inviteeName} (${inv.demoWorkEmail})`,
      previousValueSummary: `Previous expiry: ${inv.expiryTimestampIso}`,
      updatedValueSummary: `Simulated resend · Next expiry: ${nextExpiry}`,
    });
  },

  revokeInvitation: (invitationId, actorName) => {
    const inv = get().invitations.find((i) => i.id === invitationId);
    if (!inv) return;
    set((state) => ({
      invitations: state.invitations.map((i) =>
        i.id === invitationId ? { ...i, status: 'Revoked' } : i,
      ),
    }));

    useOrganizationStore.getState().recordAdminActivity({
      workspaceId: inv.workspaceId,
      actorId: 'CURRENT-SESSION',
      actorName,
      actionType: 'invitation.revoked',
      targetEntity: `${inv.inviteeName} (${inv.demoWorkEmail})`,
      previousValueSummary: `Status: ${inv.status}`,
      updatedValueSummary: 'Status: Revoked',
    });
  },

  changeInvitationRole: (invitationId, newRole, actorName) => {
    const inv = get().invitations.find((i) => i.id === invitationId);
    if (!inv || inv.status !== 'Pending') return;
    set((state) => ({
      invitations: state.invitations.map((i) =>
        i.id === invitationId ? { ...i, roleId: newRole.id, roleName: newRole.name } : i,
      ),
    }));

    useOrganizationStore.getState().recordAdminActivity({
      workspaceId: inv.workspaceId,
      actorId: 'CURRENT-SESSION',
      actorName,
      actionType: 'role.assigned',
      targetEntity: `Pending invite · ${inv.inviteeName}`,
      previousValueSummary: inv.roleName,
      updatedValueSummary: newRole.name,
    });
  },

  acceptSimulatedInvitation: (invitationId) => {
    const inv = get().invitations.find((i) => i.id === invitationId);
    if (!inv) return { ok: false, error: 'Invitation not found.' };
    if (inv.status !== 'Pending') {
      return { ok: false, error: `Invitation cannot be accepted while status is "${inv.status}".` };
    }

    const roleDef = usePermissionsStore.getState().roles.find((r) => r.id === inv.roleId);
    const branch = get().branches.find((b) => b.id === inv.branchId);

    const member: OrganizationMember = {
      id: `MEM-${Date.now().toString().slice(-4)}`,
      userId: `USR-${Date.now().toString().slice(-4)}`,
      organizationId: inv.organizationId,
      workspaceId: inv.workspaceId,
      fullName: inv.inviteeName,
      initials: buildInitials(inv.inviteeName),
      demoEmail: inv.demoWorkEmail,
      jobTitle: `${inv.roleName} (Invited Preview)`,
      primaryRoleId: inv.roleId,
      mappedSessionRole: roleDef?.mappedSessionRole ?? 'Dispatcher',
      departmentId: inv.departmentId,
      branchIds: [inv.branchId],
      primaryBranchId: inv.branchId,
      assignedRegions: branch ? [branch.region] : ['All Regions'],
      scopeType: roleDef?.defaultScopeType ?? 'Assigned branch',
      preferredLanguage: 'English',
      status: 'Active',
      joinedDateIso: '2026-12-18',
      lastSimulatedActivity: 'Just joined via simulated invitation preview',
      isMfaSimulatedEnabled: false,
      operationalResponsibilities: [`Assigned to ${inv.roleName}`],
    };

    set((state) => ({
      invitations: state.invitations.map((i) =>
        i.id === invitationId ? { ...i, status: 'Accepted' } : i,
      ),
      members: [member, ...state.members],
    }));

    useOrganizationStore.getState().recordAdminActivity({
      workspaceId: inv.workspaceId,
      actorId: member.id,
      actorName: member.fullName,
      actionType: 'member.activated',
      targetEntity: `${member.fullName} (${member.demoEmail})`,
      previousValueSummary: 'Pending Invitation',
      updatedValueSummary: `Accepted & Active as ${inv.roleName}`,
    });

    return { ok: true, member };
  },

  updateMemberAssignment: ({
    memberId,
    roleId,
    mappedSessionRole,
    departmentId,
    primaryBranchId,
    scopeType,
    assignedRegions,
    actorName,
  }) => {
    const target = get().members.find((m) => m.id === memberId);
    if (!target) return { ok: false, error: 'Member not found.' };

    const wsMembers = get().members.filter((m) => m.workspaceId === target.workspaceId);
    if (roleId && roleId !== target.primaryRoleId) {
      const ownerGuard = checkCanSuspendOrRemoveMember(wsMembers, memberId, 'demote');
      if (!ownerGuard.allowed) {
        return { ok: false, error: ownerGuard.reason };
      }
    }

    const updated: OrganizationMember = {
      ...target,
      primaryRoleId: roleId ?? target.primaryRoleId,
      mappedSessionRole: mappedSessionRole ?? target.mappedSessionRole,
      departmentId: departmentId ?? target.departmentId,
      primaryBranchId: primaryBranchId ?? target.primaryBranchId,
      branchIds:
        primaryBranchId && !target.branchIds.includes(primaryBranchId)
          ? [...target.branchIds, primaryBranchId]
          : target.branchIds,
      scopeType: scopeType ?? target.scopeType,
      assignedRegions: assignedRegions ?? target.assignedRegions,
    };

    set((state) => ({
      members: state.members.map((m) => (m.id === memberId ? updated : m)),
    }));

    useOrganizationStore.getState().recordAdminActivity({
      workspaceId: target.workspaceId,
      actorId: 'CURRENT-SESSION',
      actorName,
      actionType:
        roleId && roleId !== target.primaryRoleId ? 'role.assigned' : 'permission.changed',
      targetEntity: `${target.fullName} (${target.id})`,
      previousValueSummary: `Role ${target.primaryRoleId} · Dept ${target.departmentId} · Scope ${target.scopeType}`,
      updatedValueSummary: `Role ${updated.primaryRoleId} · Dept ${updated.departmentId} · Scope ${updated.scopeType}`,
    });

    return { ok: true };
  },

  suspendMember: (memberId, actorName) => {
    const target = get().members.find((m) => m.id === memberId);
    if (!target) return { ok: false, error: 'Member not found.' };
    const wsMembers = get().members.filter((m) => m.workspaceId === target.workspaceId);
    const guard = checkCanSuspendOrRemoveMember(wsMembers, memberId, 'suspend');

    if (!guard.allowed) {
      useOrganizationStore.getState().recordAdminActivity({
        workspaceId: target.workspaceId,
        actorId: 'CURRENT-SESSION',
        actorName,
        actionType: 'member.suspended',
        targetEntity: `${target.fullName} (${target.id})`,
        previousValueSummary: `Status: ${target.status}`,
        updatedValueSummary: 'Attempt blocked (last active owner protection)',
        outcome: 'Blocked by Guardrail',
      });
      return { ok: false, error: guard.reason };
    }

    set((state) => ({
      members: state.members.map((m) => (m.id === memberId ? { ...m, status: 'Suspended' } : m)),
    }));

    useOrganizationStore.getState().recordAdminActivity({
      workspaceId: target.workspaceId,
      actorId: 'CURRENT-SESSION',
      actorName,
      actionType: 'member.suspended',
      targetEntity: `${target.fullName} (${target.id})`,
      previousValueSummary: `Status: ${target.status}`,
      updatedValueSummary: 'Status: Suspended',
    });

    return { ok: true };
  },

  reactivateMember: (memberId, actorName) => {
    const target = get().members.find((m) => m.id === memberId);
    if (!target) return;
    set((state) => ({
      members: state.members.map((m) => (m.id === memberId ? { ...m, status: 'Active' } : m)),
    }));

    useOrganizationStore.getState().recordAdminActivity({
      workspaceId: target.workspaceId,
      actorId: 'CURRENT-SESSION',
      actorName,
      actionType: 'member.activated',
      targetEntity: `${target.fullName} (${target.id})`,
      previousValueSummary: `Status: ${target.status}`,
      updatedValueSummary: 'Status: Active',
    });
  },

  removeMember: (memberId, actorName) => {
    const target = get().members.find((m) => m.id === memberId);
    if (!target) return { ok: false, error: 'Member not found.' };
    const wsMembers = get().members.filter((m) => m.workspaceId === target.workspaceId);
    const guard = checkCanSuspendOrRemoveMember(wsMembers, memberId, 'remove');

    if (!guard.allowed) {
      return { ok: false, error: guard.reason };
    }

    set((state) => ({
      members: state.members.filter((m) => m.id !== memberId),
    }));

    useOrganizationStore.getState().recordAdminActivity({
      workspaceId: target.workspaceId,
      actorId: 'CURRENT-SESSION',
      actorName,
      actionType: 'member.removed',
      targetEntity: `${target.fullName} (${target.id})`,
      previousValueSummary: `Role: ${target.primaryRoleId}`,
      updatedValueSummary: 'Removed from workspace roster (Simulated)',
    });

    return { ok: true };
  },

  createDepartment: (workspaceId, values, actorName) => {
    const dept: Department = {
      id: `DEPT-${Date.now().toString().slice(-4)}`,
      workspaceId,
      name: values.name,
      description: values.description,
      branchId: values.branchId,
      managerMemberId: values.managerMemberId,
      status: 'Active',
      createdAtLabel: 'Just now',
    };

    set((state) => ({ departments: [...state.departments, dept] }));

    useOrganizationStore.getState().recordAdminActivity({
      workspaceId,
      actorId: 'CURRENT-SESSION',
      actorName,
      actionType: 'department.created',
      targetEntity: `${dept.name} (${dept.id})`,
      previousValueSummary: 'None',
      updatedValueSummary: `Branch: ${dept.branchId}`,
    });

    return dept;
  },

  updateDepartment: (departmentId, values, actorName) => {
    const prev = get().departments.find((d) => d.id === departmentId);
    if (!prev) return;
    set((state) => ({
      departments: state.departments.map((d) => (d.id === departmentId ? { ...d, ...values } : d)),
    }));

    useOrganizationStore.getState().recordAdminActivity({
      workspaceId: prev.workspaceId,
      actorId: 'CURRENT-SESSION',
      actorName,
      actionType: 'department.created',
      targetEntity: `${values.name} (${departmentId})`,
      previousValueSummary: prev.name,
      updatedValueSummary: `Updated manager/branch ${values.branchId}`,
    });
  },

  archiveDepartment: (departmentId, actorName) => {
    const dept = get().departments.find((d) => d.id === departmentId);
    if (!dept) return { ok: false, error: 'Department not found.' };
    const wsMembers = get().members.filter((m) => m.workspaceId === dept.workspaceId);
    const wsPolicies = useOrganizationStore
      .getState()
      .approvalPolicies.filter((p) => p.workspaceId === dept.workspaceId);

    const check = checkCanArchiveDepartment({
      members: wsMembers,
      policies: wsPolicies,
      departmentId,
    });
    if (!check.allowed) {
      return { ok: false, error: check.reason };
    }

    set((state) => ({
      departments: state.departments.map((d) =>
        d.id === departmentId ? { ...d, status: 'Archived' } : d,
      ),
    }));

    useOrganizationStore.getState().recordAdminActivity({
      workspaceId: dept.workspaceId,
      actorId: 'CURRENT-SESSION',
      actorName,
      actionType: 'department.archived',
      targetEntity: `${dept.name} (${dept.id})`,
      previousValueSummary: 'Active',
      updatedValueSummary: 'Archived (Zero active dependencies)',
    });

    return { ok: true };
  },

  transferMembersToDepartment: (fromDepartmentId, toDepartmentId, actorName) => {
    if (fromDepartmentId === toDepartmentId) return;
    const dest = get().departments.find((d) => d.id === toDepartmentId);
    if (!dest) return;

    set((state) => ({
      members: state.members.map((m) =>
        m.departmentId === fromDepartmentId ? { ...m, departmentId: toDepartmentId } : m,
      ),
    }));

    useOrganizationStore.getState().recordAdminActivity({
      workspaceId: dest.workspaceId,
      actorId: 'CURRENT-SESSION',
      actorName,
      actionType: 'permission.changed',
      targetEntity: `Department Transfer -> ${dest.name}`,
      previousValueSummary: fromDepartmentId,
      updatedValueSummary: toDepartmentId,
    });
  },

  createBranch: (workspaceId, values, actorName) => {
    const branch: Branch = {
      id: `BR-${Date.now().toString().slice(-4)}`,
      workspaceId,
      name: values.name,
      region: values.region,
      demoAddress: values.demoAddress,
      timeZone: values.timeZone,
      managerMemberId: values.managerMemberId,
      departmentIds: [],
      linkedWarehouseIds: [],
      operationalRegions: values.operationalRegions,
      status: 'Operational',
    };

    set((state) => ({ branches: [...state.branches, branch] }));

    useOrganizationStore.getState().recordAdminActivity({
      workspaceId,
      actorId: 'CURRENT-SESSION',
      actorName,
      actionType: 'branch.updated',
      targetEntity: `${branch.name} (${branch.id})`,
      previousValueSummary: 'None',
      updatedValueSummary: `Region: ${branch.region}`,
    });

    return branch;
  },

  updateBranch: (branchId, values, actorName) => {
    const prev = get().branches.find((b) => b.id === branchId);
    if (!prev) return;
    set((state) => ({
      branches: state.branches.map((b) => (b.id === branchId ? { ...b, ...values } : b)),
    }));

    useOrganizationStore.getState().recordAdminActivity({
      workspaceId: prev.workspaceId,
      actorId: 'CURRENT-SESSION',
      actorName,
      actionType: 'branch.updated',
      targetEntity: `${values.name} (${branchId})`,
      previousValueSummary: prev.region,
      updatedValueSummary: values.region,
    });
  },

  archiveBranch: (branchId, actorName) => {
    const prev = get().branches.find((b) => b.id === branchId);
    if (!prev) return;
    set((state) => ({
      branches: state.branches.map((b) => (b.id === branchId ? { ...b, status: 'Archived' } : b)),
    }));

    useOrganizationStore.getState().recordAdminActivity({
      workspaceId: prev.workspaceId,
      actorId: 'CURRENT-SESSION',
      actorName,
      actionType: 'branch.updated',
      targetEntity: `${prev.name} (${prev.id})`,
      previousValueSummary: prev.status,
      updatedValueSummary: 'Archived',
    });
  },

  deleteUnusedCustomRole: (roleId, actorName) => {
    const roles = usePermissionsStore.getState().roles;
    const check = checkCanDeleteCustomRole({
      roles,
      members: get().members,
      invitations: get().invitations,
      roleId,
    });
    if (!check.allowed) {
      return { ok: false, error: check.reason };
    }
    usePermissionsStore.getState().deleteCustomRoleDirect(roleId, actorName);
    return { ok: true };
  },

  executeSimulatedOwnershipTransfer: ({ workspaceId, fromMemberId, toMemberId }) => {
    const wsMembers = get().members.filter((m) => m.workspaceId === workspaceId);
    const fromMember = wsMembers.find((m) => m.id === fromMemberId);
    const toMember = wsMembers.find((m) => m.id === toMemberId);

    if (!fromMember || !toMember) {
      return { ok: false, error: 'Selected members not found in workspace.' };
    }
    if (toMember.status !== 'Active') {
      return {
        ok: false,
        error: `Cannot transfer simulated ownership to "${toMember.fullName}" while status is "${toMember.status}".`,
      };
    }

    set((state) => ({
      members: state.members.map((m) => {
        if (m.id === toMemberId) {
          return {
            ...m,
            primaryRoleId: 'ROLE-OWNER',
            mappedSessionRole: 'Organization Owner',
            scopeType: 'Organization-wide',
          };
        }
        if (m.id === fromMemberId) {
          return {
            ...m,
            primaryRoleId: 'ROLE-ADMIN',
            mappedSessionRole: 'Organization Admin',
          };
        }
        return m;
      }),
    }));

    const transfer: OwnershipTransferPreview = {
      id: `OWN-${Date.now().toString().slice(-4)}`,
      workspaceId,
      fromMemberId,
      fromMemberName: fromMember.fullName,
      toMemberId,
      toMemberName: toMember.fullName,
      timestampLabel: 'Just now (Simulated)',
      notes: 'Previous owner stepped down to Organization Administrator (Simulation).',
    };
    useOrganizationStore.getState().recordOwnershipTransfer(transfer);

    return { ok: true };
  },

  resetTeamStore: () =>
    set({
      members: cloneMembers(),
      invitations: cloneInvitations(),
      departments: cloneDepartments(),
      branches: cloneBranches(),
    }),
}));
