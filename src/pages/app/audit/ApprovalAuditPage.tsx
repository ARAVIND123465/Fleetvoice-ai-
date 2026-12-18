import { CheckSquare } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PermissionGuard } from '@/components/administration/permissions/PermissionGuard';
import { AuditEventTable } from '@/components/audit/AuditEventTable';
import { AuditSubNav } from '@/components/audit/AuditSubNav';
import { PageHeader } from '@/components/shared/PageHeader';
import { PermissionDenied } from '@/components/shared/PermissionDenied';
import { useAuditLogs } from '@/hooks/useAuditLogs';

export default function ApprovalAuditPage(): JSX.Element {
  const { activeWorkspace, workspaceEvents, canExportAudit } = useAuditLogs();
  const approvalEvents = workspaceEvents.filter((ev) => ev.eventCategory === 'Approvals');

  return (
    <PermissionGuard
      permission="audit.view"
      fallback={<PermissionDenied moduleName="Approval Audit History" />}
    >
      <div className="space-y-6">
        <PageHeader
          eyebrow="Human-in-the-Loop Governance"
          title="Approval Decision Audit"
          description={`Verified trail of approval requests, human reviews, rejections, and expirations for ${activeWorkspace.organizationName}.`}
          badgeLabel="Simulated · Approval != Execution"
          badgeTone="coral"
          actions={
            <Link
              to="/app/approvals"
              className="btn-primary inline-flex items-center gap-1.5 text-xs"
            >
              <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
              Open Approval Center
            </Link>
          }
        />
        <AuditSubNav />

        <div className="rounded-2xl border border-powder-deep/35 bg-powder-soft/30 p-4 text-xs text-navy">
          <strong>Lifecycle Distinction:</strong> Approval decisions record human authorization
          only. Downstream completion requires a separate <code>Executed (Simulated)</code> event in
          the correlated incident or workflow chain.
        </div>

        <AuditEventTable events={approvalEvents} canExport={canExportAudit} />
      </div>
    </PermissionGuard>
  );
}
