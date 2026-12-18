import { useMemo } from 'react';
import { mapSessionRoleToDefaultRoleId } from '@/config/defaultRoles';
import {
  canAccessResource,
  computeEffectivePermissions,
  hasAllPermissions,
  hasAnyPermission,
  hasPermission,
} from '@/services/permission.service';
import { useAuthStore } from '@/stores/auth.store';
import { usePermissionsStore } from '@/stores/permissions.store';
import { useTeamStore } from '@/stores/team.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import type { PermissionId, RoleDefinition } from '@/types/permission.types';

export function usePermissions() {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const sessionUser = useAuthStore((s) => s.user);
  const roles = usePermissionsStore((s) => s.roles);
  const inspectedIdMap = usePermissionsStore((s) => s.inspectedMemberIdByWorkspace);
  const setInspectedMemberId = usePermissionsStore((s) => s.setInspectedMemberId);
  const activeBranchMap = usePermissionsStore((s) => s.activeBranchFilterByWorkspace);
  const setBranchFilter = usePermissionsStore((s) => s.setBranchFilter);

  const allMembers = useTeamStore((s) => s.members);
  const allBranches = useTeamStore((s) => s.branches);

  const workspaceRoles = useMemo(
    () => roles.filter((r) => r.workspaceId === 'system' || r.workspaceId === activeWorkspace.id),
    [roles, activeWorkspace.id],
  );

  const workspaceMembers = useMemo(
    () => allMembers.filter((m) => m.workspaceId === activeWorkspace.id),
    [allMembers, activeWorkspace.id],
  );

  const workspaceBranches = useMemo(
    () => allBranches.filter((b) => b.workspaceId === activeWorkspace.id),
    [allBranches, activeWorkspace.id],
  );

  // Resolve current session user's matched member or session baseline role cleanly
  const currentRoleDef: RoleDefinition = useMemo(() => {
    const matchedMember = workspaceMembers.find(
      (m) => m.demoEmail.toLowerCase() === sessionUser.workEmail.toLowerCase(),
    );
    const roleId = matchedMember
      ? matchedMember.primaryRoleId
      : mapSessionRoleToDefaultRoleId(sessionUser.role);
    return (
      workspaceRoles.find((r) => r.id === roleId) ??
      workspaceRoles.find((r) => r.id === mapSessionRoleToDefaultRoleId(sessionUser.role)) ??
      workspaceRoles[workspaceRoles.length - 1]
    );
  }, [workspaceMembers, workspaceRoles, sessionUser.workEmail, sessionUser.role]);

  const matchedSessionMember = useMemo(
    () =>
      workspaceMembers.find(
        (m) => m.demoEmail.toLowerCase() === sessionUser.workEmail.toLowerCase(),
      ) ?? null,
    [workspaceMembers, sessionUser.workEmail],
  );

  const currentScope = useMemo(() => {
    const selectedBranchId = activeBranchMap[activeWorkspace.id] ?? 'all';
    if (selectedBranchId !== 'all') {
      const br = workspaceBranches.find((b) => b.id === selectedBranchId);
      return {
        memberStatus: matchedSessionMember?.status ?? 'Active',
        scopeType: 'Assigned branch' as const,
        allowedBranchIds: [selectedBranchId],
        allowedRegions: br ? [br.region] : [],
        allowedDepartmentIds: br ? br.departmentIds : [],
        explicitResourceIds: [],
      };
    }
    if (matchedSessionMember) {
      return {
        memberStatus: matchedSessionMember.status,
        scopeType: matchedSessionMember.scopeType,
        allowedBranchIds: matchedSessionMember.branchIds,
        allowedRegions: matchedSessionMember.assignedRegions,
        allowedDepartmentIds: [matchedSessionMember.departmentId],
        explicitResourceIds: [],
      };
    }
    return {
      memberStatus: 'Active',
      scopeType: currentRoleDef.defaultScopeType,
      allowedBranchIds: workspaceBranches.map((b) => b.id),
      allowedRegions: ['All Regions'],
      allowedDepartmentIds: [],
      explicitResourceIds: [],
    };
  }, [
    activeBranchMap,
    activeWorkspace.id,
    workspaceBranches,
    matchedSessionMember,
    currentRoleDef,
  ]);

  const grantedSet = useMemo(() => {
    if (matchedSessionMember && matchedSessionMember.status !== 'Active') {
      return new Set<PermissionId>();
    }
    // Always evaluate mapped session role permissions if user switched role via Profile Role Switcher
    const sessionBaselineId = mapSessionRoleToDefaultRoleId(sessionUser.role);
    const activeRole =
      matchedSessionMember && matchedSessionMember.mappedSessionRole === sessionUser.role
        ? currentRoleDef
        : (workspaceRoles.find((r) => r.id === sessionBaselineId) ?? currentRoleDef);

    return new Set<PermissionId>(activeRole.permissions);
  }, [matchedSessionMember, sessionUser.role, currentRoleDef, workspaceRoles]);

  const inspectedMember = useMemo(() => {
    const targetId = inspectedIdMap[activeWorkspace.id];
    return workspaceMembers.find((m) => m.id === targetId) ?? workspaceMembers[0] ?? null;
  }, [inspectedIdMap, activeWorkspace.id, workspaceMembers]);

  const inspectedResolution = useMemo(() => {
    if (!inspectedMember) return null;
    return computeEffectivePermissions({
      member: inspectedMember,
      roles: workspaceRoles,
    });
  }, [inspectedMember, workspaceRoles]);

  return {
    activeWorkspace,
    sessionUser,
    workspaceRoles,
    workspaceBranches,
    activeBranchFilter: activeBranchMap[activeWorkspace.id] ?? 'all',
    setBranchFilter: (branchId: string | 'all') => setBranchFilter(activeWorkspace.id, branchId),
    currentRoleDef,
    grantedSet,
    currentScope,
    hasPermission: (permissionId: PermissionId) => hasPermission(grantedSet, permissionId),
    hasAnyPermission: (perms: ReadonlyArray<PermissionId>) => hasAnyPermission(grantedSet, perms),
    hasAllPermissions: (perms: ReadonlyArray<PermissionId>) => hasAllPermissions(grantedSet, perms),
    canAccessResource: (res: {
      region?: string;
      branchId?: string;
      departmentId?: string;
      resourceId?: string;
    }) => canAccessResource(currentScope, res),
    inspectedMember,
    inspectedResolution,
    setInspectedMemberId: (memberId: string) => setInspectedMemberId(activeWorkspace.id, memberId),
  };
}
