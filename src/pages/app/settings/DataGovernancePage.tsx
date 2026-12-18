import { usePermissions, useWorkspaceSettings } from '@/hooks';
import { useSettingsStore } from '@/stores/settings.store';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { PermissionGuard } from '@/components/administration/permissions/PermissionGuard';
import { SettingsNavLayout } from '@/components/settings/SettingsNavLayout';
import { DataGovernancePanel } from '@/components/settings/governance/DataGovernancePanel';

export default function DataGovernancePage(): JSX.Element {
  const { activeWorkspace, sessionUser, hasPermission } = usePermissions();
  const { workspaceRetentionPolicies } = useWorkspaceSettings();
  const updateRetentionPolicy = useSettingsStore((s) => s.updateRetentionPolicy);

  return (
    <PageContainer className="max-w-[1440px]">
      <SettingsNavLayout>
        <PageHeader
          eyebrow={`${activeWorkspace.organizationName} · Retention & Redaction`}
          title="Data Governance Settings"
          description="Preview retention windows, transcript field redaction, RBAC export guards, and deletion review requirements."
          badgeLabel="No Auto-Deletion · No Compliance Claims"
          badgeTone="coral"
        />

        <PermissionGuard permission="security.manage">{null}</PermissionGuard>

        <DataGovernancePanel
          policies={workspaceRetentionPolicies}
          canManage={hasPermission('security.manage')}
          onUpdatePolicy={(id, patch) => updateRetentionPolicy(id, patch, sessionUser.fullName)}
        />
      </SettingsNavLayout>
    </PageContainer>
  );
}
