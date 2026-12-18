import { PermissionGuard } from '@/components/administration/permissions/PermissionGuard';
import { AuditSubNav } from '@/components/audit/AuditSubNav';
import { SecurityEventPanel } from '@/components/audit/SecurityEventPanel';
import { PageHeader } from '@/components/shared/PageHeader';
import { PermissionDenied } from '@/components/shared/PermissionDenied';
import { useAuditLogs } from '@/hooks/useAuditLogs';
import { usePermissions } from '@/hooks/usePermissions';
import { useAuditStore } from '@/stores/audit.store';

export default function SecurityEventsPage(): JSX.Element {
  const { activeWorkspace, workspaceEvents, workspaceReviewNotes, canAddReviewNote } =
    useAuditLogs();
  const { sessionUser, currentRoleDef } = usePermissions();
  const addReviewNote = useAuditStore((s) => s.addReviewNote);

  return (
    <PermissionGuard
      permission="audit.view"
      fallback={<PermissionDenied moduleName="Audit Logs and Governance" />}
    >
      <PermissionGuard
        permission="audit.security.view"
        fallback={<PermissionDenied moduleName="Security Event Monitoring" />}
      >
        <div className="space-y-6">
          <PageHeader
            eyebrow="Security & Access Audit"
            title="Security Event Monitoring"
            description={`Review simulated sign-in outcomes, permission denials, sensitive export attempts, and flagged events for ${activeWorkspace.organizationName}.`}
            badgeLabel="Simulated · Redacted"
            badgeTone="coral"
          />
          <AuditSubNav />

          <SecurityEventPanel
            events={workspaceEvents}
            reviewNotes={workspaceReviewNotes}
            canReview={canAddReviewNote}
            onAddNote={(eventId, note) => {
              addReviewNote({
                eventId,
                workspaceId: activeWorkspace.id,
                authorName: sessionUser.fullName,
                authorRole: currentRoleDef.name,
                note,
              });
            }}
          />
        </div>
      </PermissionGuard>
    </PermissionGuard>
  );
}
