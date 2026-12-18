import { PermissionGuard } from '@/components/administration/permissions/PermissionGuard';
import { AuditSubNav } from '@/components/audit/AuditSubNav';
import { GovernanceSettingsPanel } from '@/components/audit/GovernanceSettingsPanel';
import { PageHeader } from '@/components/shared/PageHeader';
import { PermissionDenied } from '@/components/shared/PermissionDenied';
import { useAuditLogs } from '@/hooks/useAuditLogs';
import { useAuditStore } from '@/stores/audit.store';

export default function GovernancePage(): JSX.Element {
  const { activeWorkspace, activeGovernance, canManageGovernance } = useAuditLogs();
  const updateGovernanceSettings = useAuditStore((s) => s.updateGovernanceSettings);

  return (
    <PermissionGuard
      permission="audit.view"
      fallback={<PermissionDenied moduleName="Audit Logs and Governance" />}
    >
      <div className="space-y-6">
        <PageHeader
          eyebrow="Governance Preferences"
          title="Audit Retention & Redaction Policies"
          description={`Configure retention windows, transcript masking defaults, and bulk export review preferences for ${activeWorkspace.organizationName}.`}
          badgeLabel="Simulated Preferences Only"
          badgeTone="coral"
        />
        <AuditSubNav />

        <PermissionGuard
          permission="audit.governance.manage"
          fallback={<PermissionDenied moduleName="Governance Policy Configuration" />}
        >
          <GovernanceSettingsPanel
            settings={activeGovernance}
            canManage={canManageGovernance}
            onUpdate={(patch) => updateGovernanceSettings(activeWorkspace.id, patch)}
          />
        </PermissionGuard>
      </div>
    </PermissionGuard>
  );
}
