import { create } from 'zustand';
import { PERMISSION_REGISTRY } from '@/config/permissions';
import { SYSTEM_DEFAULT_ROLES } from '@/config/defaultRoles';
import type { CustomRoleValues } from '@/schemas/role.schema';
import { validateDelegationScope } from '@/services/permission.service';
import type {
  PermissionCategory,
  PermissionId,
  ResourceAccessScopeType,
  RoleDefinition,
} from '@/types/permission.types';
import { useOrganizationStore } from './organization.store';

function cloneSystemRoles(): RoleDefinition[] {
  return SYSTEM_DEFAULT_ROLES.map((r) => ({
    ...r,
    permissions: [...r.permissions],
    allowedModules: [...r.allowedModules],
    sensitiveActionRestrictions: [...r.sensitiveActionRestrictions],
  }));
}

function deriveModulesFromPermissions(perms: ReadonlyArray<PermissionId>): PermissionCategory[] {
  const byId = new Map(PERMISSION_REGISTRY.map((p) => [p.id, p.category]));
  const mods = new Set<PermissionCategory>();
  perms.forEach((p) => {
    const c = byId.get(p);
    if (c) mods.add(c);
  });
  return Array.from(mods);
}

export interface PermissionsStoreState {
  roles: RoleDefinition[];
  inspectedMemberIdByWorkspace: Record<string, string>;
  activeBranchFilterByWorkspace: Record<string, string | 'all'>;

  setInspectedMemberId: (workspaceId: string, memberId: string) => void;
  setBranchFilter: (workspaceId: string, branchId: string | 'all') => void;

  createCustomRole: (params: {
    workspaceId: string;
    values: CustomRoleValues;
    granterAllowed: ReadonlySet<PermissionId>;
    actorName: string;
  }) => { ok: boolean; role?: RoleDefinition; error?: string };

  duplicateRole: (
    workspaceId: string,
    sourceRoleId: string,
    actorName: string,
  ) => RoleDefinition | null;

  updateCustomRole: (params: {
    roleId: string;
    values: CustomRoleValues;
    granterAllowed: ReadonlySet<PermissionId>;
    actorName: string;
  }) => { ok: boolean; error?: string };

  deleteCustomRoleDirect: (roleId: string, actorName: string) => void;
  resetPermissionsStore: () => void;
}

export const usePermissionsStore = create<PermissionsStoreState>((set, get) => ({
  roles: cloneSystemRoles(),
  inspectedMemberIdByWorkspace: {
    'ws-primary': 'MEM-101',
    'ws-west-freight': 'MEM-201',
    'ws-coldchain': 'MEM-301',
  },
  activeBranchFilterByWorkspace: {
    'ws-primary': 'all',
    'ws-west-freight': 'all',
    'ws-coldchain': 'all',
  },

  setInspectedMemberId: (workspaceId, memberId) =>
    set((state) => ({
      inspectedMemberIdByWorkspace: {
        ...state.inspectedMemberIdByWorkspace,
        [workspaceId]: memberId,
      },
    })),

  setBranchFilter: (workspaceId, branchId) =>
    set((state) => ({
      activeBranchFilterByWorkspace: {
        ...state.activeBranchFilterByWorkspace,
        [workspaceId]: branchId,
      },
    })),

  createCustomRole: ({ workspaceId, values, granterAllowed, actorName }) => {
    const delegationCheck = validateDelegationScope(granterAllowed, values.permissions);
    if (!delegationCheck.valid) {
      return {
        ok: false,
        error: `Delegation boundary blocked creating permissions outside your scope: ${delegationCheck.unauthorizedPermissions.join(', ')}.`,
      };
    }

    const mappedSessionRole = values.permissions.includes('roles.create')
      ? 'Organization Admin'
      : values.permissions.includes('workflows.publish') ||
          values.permissions.includes('voice_agents.publish')
        ? 'Operations Manager'
        : values.permissions.includes('fleet.update')
          ? 'Fleet Manager'
          : values.permissions.includes('incidents.create')
            ? 'Dispatcher'
            : values.permissions.includes('analytics.view')
              ? 'Analyst'
              : 'Viewer';

    const newRole: RoleDefinition = {
      id: `ROLE-CUST-${Date.now().toString().slice(-4)}`,
      workspaceId,
      name: values.name,
      mappedSessionRole,
      description: values.description,
      roleType: 'Organization-defined',
      isProtected: false,
      isApprovalAuthority: values.isApprovalAuthority,
      permissions: [...values.permissions],
      defaultScopeType: values.defaultScopeType as ResourceAccessScopeType,
      allowedModules: deriveModulesFromPermissions(values.permissions),
      sensitiveActionRestrictions: values.sensitiveActionRestrictionsText
        ? [values.sensitiveActionRestrictionsText]
        : ['Custom organization role — respects mandatory approval and workspace boundaries.'],
      createdAtLabel: 'Just now (Simulated)',
      lastModifiedLabel: 'Just now (Simulated)',
    };

    set((state) => ({
      roles: [...state.roles, newRole],
    }));

    useOrganizationStore.getState().recordAdminActivity({
      workspaceId,
      actorId: 'CURRENT-SESSION',
      actorName,
      actionType: 'role.created',
      targetEntity: `${newRole.name} (${newRole.id})`,
      previousValueSummary: 'None',
      updatedValueSummary: `${newRole.permissions.length} permission(s) · Scope: ${newRole.defaultScopeType}`,
    });

    return { ok: true, role: newRole };
  },

  duplicateRole: (workspaceId, sourceRoleId, actorName) => {
    const src = get().roles.find((r) => r.id === sourceRoleId);
    if (!src) return null;

    const copy: RoleDefinition = {
      ...src,
      id: `ROLE-CUST-${Date.now().toString().slice(-4)}`,
      workspaceId,
      name: `${src.name} Copy`,
      roleType: 'Organization-defined',
      isProtected: false,
      permissions: [...src.permissions],
      allowedModules: [...src.allowedModules],
      sensitiveActionRestrictions: [...src.sensitiveActionRestrictions],
      createdAtLabel: 'Just now (Duplicated)',
      lastModifiedLabel: 'Just now (Duplicated)',
    };

    set((state) => ({ roles: [...state.roles, copy] }));

    useOrganizationStore.getState().recordAdminActivity({
      workspaceId,
      actorId: 'CURRENT-SESSION',
      actorName,
      actionType: 'role.created',
      targetEntity: copy.name,
      previousValueSummary: `Cloned from ${src.name}`,
      updatedValueSummary: `${copy.permissions.length} permission(s)`,
    });

    return copy;
  },

  updateCustomRole: ({ roleId, values, granterAllowed, actorName }) => {
    const target = get().roles.find((r) => r.id === roleId);
    if (!target) return { ok: false, error: 'Role not found.' };
    if (target.isProtected || target.roleType === 'System-defined') {
      return { ok: false, error: 'Protected system roles cannot be modified.' };
    }

    const delegationCheck = validateDelegationScope(granterAllowed, values.permissions);
    if (!delegationCheck.valid) {
      return {
        ok: false,
        error: `Delegation boundary blocked adding permissions beyond your grant: ${delegationCheck.unauthorizedPermissions.join(', ')}.`,
      };
    }

    const updated: RoleDefinition = {
      ...target,
      name: values.name,
      description: values.description,
      defaultScopeType: values.defaultScopeType,
      isApprovalAuthority: values.isApprovalAuthority,
      permissions: [...values.permissions],
      allowedModules: deriveModulesFromPermissions(values.permissions),
      sensitiveActionRestrictions: values.sensitiveActionRestrictionsText
        ? [values.sensitiveActionRestrictionsText]
        : target.sensitiveActionRestrictions,
      lastModifiedLabel: 'Just now (Simulated)',
    };

    set((state) => ({
      roles: state.roles.map((r) => (r.id === roleId ? updated : r)),
    }));

    if (target.workspaceId !== 'system') {
      useOrganizationStore.getState().recordAdminActivity({
        workspaceId: target.workspaceId,
        actorId: 'CURRENT-SESSION',
        actorName,
        actionType: 'role.updated',
        targetEntity: updated.name,
        previousValueSummary: `${target.permissions.length} permissions`,
        updatedValueSummary: `${updated.permissions.length} permissions · ${updated.defaultScopeType}`,
      });
    }

    return { ok: true };
  },

  deleteCustomRoleDirect: (roleId, actorName) => {
    const target = get().roles.find((r) => r.id === roleId);
    if (!target || target.isProtected) return;
    set((state) => ({
      roles: state.roles.filter((r) => r.id !== roleId),
    }));
    if (target.workspaceId !== 'system') {
      useOrganizationStore.getState().recordAdminActivity({
        workspaceId: target.workspaceId,
        actorId: 'CURRENT-SESSION',
        actorName,
        actionType: 'role.updated',
        targetEntity: `${target.name} (${target.id})`,
        previousValueSummary: 'Organization-defined custom role',
        updatedValueSummary: 'Deleted (no assigned members)',
      });
    }
  },

  resetPermissionsStore: () =>
    set({
      roles: cloneSystemRoles(),
      inspectedMemberIdByWorkspace: {
        'ws-primary': 'MEM-101',
        'ws-west-freight': 'MEM-201',
        'ws-coldchain': 'MEM-301',
      },
      activeBranchFilterByWorkspace: {
        'ws-primary': 'all',
        'ws-west-freight': 'all',
        'ws-coldchain': 'all',
      },
    }),
}));
