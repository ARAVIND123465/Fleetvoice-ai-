import { PermissionGuard } from '@/components/administration/permissions/PermissionGuard';
import { AuditEventTable } from '@/components/audit/AuditEventTable';
import { AuditSubNav } from '@/components/audit/AuditSubNav';
import { PageHeader } from '@/components/shared/PageHeader';
import { PermissionDenied } from '@/components/shared/PermissionDenied';
import { useAuditLogs } from '@/hooks/useAuditLogs';

export default function DataAccessAuditPage(): JSX.Element {
  const { activeWorkspace, workspaceEvents, canExportAudit } = useAuditLogs();
  const dataAccessEvents = workspaceEvents.filter((ev) => ev.eventCategory === 'Data Access');

  return (
    <PermissionGuard
      permission="audit.view"
      fallback={<PermissionDenied moduleName="Sensitive Data Access Monitoring" />}
    >
      <div className="space-y-6">
        <PageHeader
          eyebrow="Privacy & Data Access"
          title="Sensitive Data Access Audit"
          description={`Track redacted access events for call transcripts, knowledge documents, billing metadata, and CSV exports in ${activeWorkspace.organizationName}.`}
          badgeLabel="Simulated · Redacted"
          badgeTone="powder"
        />
        <AuditSubNav />

        <div className="rounded-2xl border border-powder-deep/35 bg-powder-soft/30 p-4 text-xs text-navy">
          <strong>Non-Surveillance Boundary:</strong> Records application-level views and exports of
          operational resources only. FleetVoice AI does not perform keystroke logging, screen
          recording, or employee surveillance.
        </div>

        <AuditEventTable events={dataAccessEvents} canExport={canExportAudit} />
      </div>
    </PermissionGuard>
  );
}
