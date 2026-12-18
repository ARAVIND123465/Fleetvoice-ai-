import { usePermissions, useTeamMembers, useWorkspaceSettings } from '@/hooks';
import { useSettingsStore } from '@/stores/settings.store';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { PermissionGuard } from '@/components/administration/permissions/PermissionGuard';
import { SettingsNavLayout } from '@/components/settings/SettingsNavLayout';
import { MFAPreview } from '@/components/settings/security/MFAPreview';
import { SecurityOverview } from '@/components/settings/security/SecurityOverview';
import { SSOPreview } from '@/components/settings/security/SSOPreview';

export default function SecuritySettingsPage(): JSX.Element {
  const { workspaceRoles } = useTeamMembers();
  const { activeWorkspace, sessionUser, hasPermission } = usePermissions();
  const { securityPolicies, activePasswordPolicy, activeMFAPreview, workspaceSSOConfigs } =
    useWorkspaceSettings();

  const updatePasswordPolicy = useSettingsStore((s) => s.updatePasswordPolicy);
  const toggleMFAMethodPreview = useSettingsStore((s) => s.toggleMFAMethodPreview);
  const setMFAEnforcement = useSettingsStore((s) => s.setMFAEnforcement);
  const updateSSOConfig = useSettingsStore((s) => s.updateSSOConfig);

  const canManageSecurity = hasPermission('security.manage');

  return (
    <PageContainer className="max-w-[1440px]">
      <SettingsNavLayout>
        <PageHeader
          eyebrow={`${activeWorkspace.organizationName} · Security Governance`}
          title="Security Center & IAM Previews"
          description="Configure password rules, simulated MFA preferences, session policies, and future-ready OIDC/SAML SSO domain placeholders cleanly without collecting secrets."
          badgeLabel="Simulated Security Preview"
          badgeTone="coral"
        />

        <PermissionGuard permission="security.manage">{null}</PermissionGuard>

        <SecurityOverview
          policies={securityPolicies}
          passwordPolicy={activePasswordPolicy}
          canManage={canManageSecurity}
          onUpdatePasswordPolicy={(patch) =>
            updatePasswordPolicy(activeWorkspace.id, patch, sessionUser.fullName)
          }
        />

        <MFAPreview
          mfa={activeMFAPreview}
          canManage={canManageSecurity}
          onToggleMethod={(method) =>
            toggleMFAMethodPreview(activeWorkspace.id, method, sessionUser.fullName)
          }
          onChangeEnforcement={(enf) =>
            setMFAEnforcement(activeWorkspace.id, enf, sessionUser.fullName)
          }
        />

        <SSOPreview
          ssoConfigs={workspaceSSOConfigs}
          roles={workspaceRoles}
          canManage={canManageSecurity}
          onUpdateSSO={(id, patch) => updateSSOConfig(id, patch, sessionUser.fullName)}
        />
      </SettingsNavLayout>
    </PageContainer>
  );
}
