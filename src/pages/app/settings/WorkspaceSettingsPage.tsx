import { useState } from 'react';
import { usePermissions, useWorkspaceSettings } from '@/hooks';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { PermissionGuard } from '@/components/administration/permissions/PermissionGuard';
import { SettingsNavLayout } from '@/components/settings/SettingsNavLayout';
import { WorkspaceSettingsForm } from '@/components/settings/workspace/WorkspaceSettingsForm';

export default function WorkspaceSettingsPage(): JSX.Element {
  const { activeWorkspace, activeWorkspaceSettings, updateWorkspaceSettings } =
    useWorkspaceSettings();
  const { sessionUser, hasPermission } = usePermissions();
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  const canEdit = hasPermission('organization.update');

  return (
    <PageContainer className="max-w-[1440px]">
      <SettingsNavLayout>
        <PageHeader
          eyebrow={`${activeWorkspace.organizationName} · Workspace`}
          title="Workspace Preferences"
          description="Configure units, regional defaults, date/time display, and landing view scoped strictly to the active workspace."
          badgeLabel={activeWorkspaceSettings.currencyPreference}
          badgeTone="powder"
        />

        {savedBanner ? (
          <div
            role="status"
            className="rounded-2xl border border-success/35 bg-success-soft px-4 py-3 text-xs font-semibold text-success"
          >
            {savedBanner}
          </div>
        ) : null}

        <PermissionGuard permission="organization.update">{null}</PermissionGuard>

        <WorkspaceSettingsForm
          key={activeWorkspaceSettings.workspaceId}
          settings={activeWorkspaceSettings}
          canEdit={canEdit}
          onSave={(vals) => {
            updateWorkspaceSettings(activeWorkspace.id, vals, sessionUser.fullName);
            setSavedBanner(
              `Saved preferences cleanly for "${vals.workspaceName}" without touching other workspaces.`,
            );
          }}
        />
      </SettingsNavLayout>
    </PageContainer>
  );
}
