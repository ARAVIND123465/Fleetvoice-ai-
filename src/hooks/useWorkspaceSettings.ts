import { useMemo } from 'react';
import { useOrganizationStore } from '@/stores/organization.store';
import { useSettingsStore } from '@/stores/settings.store';
import { useWorkspaceStore } from '@/stores/workspace.store';

export function useWorkspaceSettings() {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const workspaceSettingsList = useOrganizationStore((s) => s.workspaceSettings);
  const updateWorkspaceSettings = useOrganizationStore((s) => s.updateWorkspaceSettings);

  const securityPolicies = useSettingsStore((s) => s.securityPolicies);
  const passwordPolicies = useSettingsStore((s) => s.passwordPolicies);
  const mfaPreviews = useSettingsStore((s) => s.mfaPreviews);
  const sessions = useSettingsStore((s) => s.sessions);
  const ssoConfigs = useSettingsStore((s) => s.ssoConfigs);
  const retentionPolicies = useSettingsStore((s) => s.retentionPolicies);
  const notificationPreferences = useSettingsStore((s) => s.notificationPreferences);
  const userPreference = useSettingsStore((s) => s.userPreference);

  const activeWorkspaceSettings = useMemo(
    () =>
      workspaceSettingsList.find((w) => w.workspaceId === activeWorkspace.id) ??
      workspaceSettingsList[0],
    [workspaceSettingsList, activeWorkspace.id],
  );

  const activePasswordPolicy = useMemo(
    () => passwordPolicies.find((p) => p.workspaceId === activeWorkspace.id) ?? passwordPolicies[0],
    [passwordPolicies, activeWorkspace.id],
  );

  const activeMFAPreview = useMemo(
    () => mfaPreviews.find((m) => m.workspaceId === activeWorkspace.id) ?? mfaPreviews[0],
    [mfaPreviews, activeWorkspace.id],
  );

  return {
    activeWorkspace,
    activeWorkspaceSettings,
    updateWorkspaceSettings,
    securityPolicies: useMemo(
      () => securityPolicies.filter((p) => p.workspaceId === activeWorkspace.id),
      [securityPolicies, activeWorkspace.id],
    ),
    activePasswordPolicy,
    activeMFAPreview,
    workspaceSessions: useMemo(
      () => sessions.filter((s) => s.workspaceId === activeWorkspace.id),
      [sessions, activeWorkspace.id],
    ),
    workspaceSSOConfigs: useMemo(
      () => ssoConfigs.filter((c) => c.workspaceId === activeWorkspace.id),
      [ssoConfigs, activeWorkspace.id],
    ),
    workspaceRetentionPolicies: useMemo(
      () => retentionPolicies.filter((r) => r.workspaceId === activeWorkspace.id),
      [retentionPolicies, activeWorkspace.id],
    ),
    workspaceNotificationPrefs: useMemo(
      () => notificationPreferences.filter((n) => n.workspaceId === activeWorkspace.id),
      [notificationPreferences, activeWorkspace.id],
    ),
    userPreference,
  };
}
