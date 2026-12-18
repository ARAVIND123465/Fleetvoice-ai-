import { PageHeader } from '@/components/shared/PageHeader';
import { PlatformAuditPanel } from '@/components/superadmin/PlatformAuditPanel';
import { PlatformGuard } from '@/components/superadmin/PlatformGuard';

export default function PlatformAuditLogsPage(): JSX.Element {
  return (
    <PlatformGuard permission="platform.audit.view" areaName="Platform Admin Audit Logs">
      <div className="space-y-6">
        <PageHeader
          eyebrow="Internal Accountability"
          title="Platform Operator Audit Trail"
          description="Isolated ledger of platform administrator actions, tenant lifecycle interventions, plan revisions, and flag rollouts."
          badgeLabel="Isolated from Tenant Logs"
          badgeTone="coral"
        />
        <PlatformAuditPanel />
      </div>
    </PlatformGuard>
  );
}
