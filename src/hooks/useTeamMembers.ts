import { useMemo } from 'react';
import { SUBSCRIPTION_PLANS } from '@/data/subscriptionPlans.mock';
import { usePermissionsStore } from '@/stores/permissions.store';
import { useSubscriptionStore } from '@/stores/subscription.store';
import { useTeamStore } from '@/stores/team.store';
import { useWorkspaceStore } from '@/stores/workspace.store';

export function useTeamMembers() {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const members = useTeamStore((s) => s.members);
  const invitations = useTeamStore((s) => s.invitations);
  const departments = useTeamStore((s) => s.departments);
  const branches = useTeamStore((s) => s.branches);
  const roles = usePermissionsStore((s) => s.roles);
  const subscriptions = useSubscriptionStore((s) => s.subscriptions);

  const workspaceMembers = useMemo(
    () => members.filter((m) => m.workspaceId === activeWorkspace.id),
    [members, activeWorkspace.id],
  );

  const workspaceInvitations = useMemo(
    () => invitations.filter((i) => i.workspaceId === activeWorkspace.id),
    [invitations, activeWorkspace.id],
  );

  const workspaceDepartments = useMemo(
    () => departments.filter((d) => d.workspaceId === activeWorkspace.id),
    [departments, activeWorkspace.id],
  );

  const workspaceBranches = useMemo(
    () => branches.filter((b) => b.workspaceId === activeWorkspace.id),
    [branches, activeWorkspace.id],
  );

  const workspaceRoles = useMemo(
    () => roles.filter((r) => r.workspaceId === 'system' || r.workspaceId === activeWorkspace.id),
    [roles, activeWorkspace.id],
  );

  const maxTeamMembersAllowance = useMemo(() => {
    const sub = subscriptions.find((s) => s.workspaceId === activeWorkspace.id);
    if (!sub) return null;
    return (
      sub.customOverrides?.maxTeamMembers ??
      SUBSCRIPTION_PLANS[sub.planId].entitlements.maxTeamMembers
    );
  }, [subscriptions, activeWorkspace.id]);

  const metrics = useMemo(() => {
    const activeCount = workspaceMembers.filter((m) => m.status === 'Active').length;
    const suspendedCount = workspaceMembers.filter((m) => m.status === 'Suspended').length;
    const pendingInvitesCount = workspaceInvitations.filter((i) => i.status === 'Pending').length;
    const occupied =
      workspaceMembers.filter((m) => m.status !== 'Deactivated').length + pendingInvitesCount;
    const availableAllowance =
      maxTeamMembersAllowance === null ? null : Math.max(0, maxTeamMembersAllowance - occupied);

    return {
      totalMembers: workspaceMembers.length,
      activeMembers: activeCount,
      suspendedMembers: suspendedCount,
      pendingInvitations: pendingInvitesCount,
      configuredRoles: workspaceRoles.length,
      customRoles: workspaceRoles.filter((r) => r.roleType === 'Organization-defined').length,
      departmentsCount: workspaceDepartments.filter((d) => d.status === 'Active').length,
      branchesCount: workspaceBranches.filter((b) => b.status !== 'Archived').length,
      maxTeamMembersAllowance,
      availableAllowance,
    };
  }, [
    workspaceMembers,
    workspaceInvitations,
    workspaceRoles,
    workspaceDepartments,
    workspaceBranches,
    maxTeamMembersAllowance,
  ]);

  return {
    activeWorkspace,
    workspaceMembers,
    workspaceInvitations,
    workspaceDepartments,
    workspaceBranches,
    workspaceRoles,
    metrics,
  };
}
