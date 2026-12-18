import { useMemo } from 'react';
import { useOrganizationStore } from '@/stores/organization.store';
import { useWorkspaceStore } from '@/stores/workspace.store';

export function useOrganization() {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const orgSettingsList = useOrganizationStore((s) => s.orgSettings);
  const approvalPolicies = useOrganizationStore((s) => s.approvalPolicies);
  const activityEvents = useOrganizationStore((s) => s.activityEvents);
  const ownershipTransfers = useOrganizationStore((s) => s.ownershipTransfers);

  const orgSettings = useMemo(
    () => orgSettingsList.find((o) => o.workspaceId === activeWorkspace.id) ?? orgSettingsList[0],
    [orgSettingsList, activeWorkspace.id],
  );

  const workspacePolicies = useMemo(
    () => approvalPolicies.filter((p) => p.workspaceId === activeWorkspace.id),
    [approvalPolicies, activeWorkspace.id],
  );

  const workspaceActivity = useMemo(
    () => activityEvents.filter((e) => e.workspaceId === activeWorkspace.id),
    [activityEvents, activeWorkspace.id],
  );

  const workspaceTransfers = useMemo(
    () => ownershipTransfers.filter((t) => t.workspaceId === activeWorkspace.id),
    [ownershipTransfers, activeWorkspace.id],
  );

  return {
    activeWorkspace,
    orgSettings,
    workspacePolicies,
    workspaceActivity,
    workspaceTransfers,
    updateOrganizationSettings: useOrganizationStore((s) => s.updateOrganizationSettings),
    updateVoiceAIDefaults: useOrganizationStore((s) => s.updateVoiceAIDefaults),
    createApprovalPolicy: useOrganizationStore((s) => s.createApprovalPolicy),
    toggleApprovalPolicyStatus: useOrganizationStore((s) => s.toggleApprovalPolicyStatus),
  };
}
