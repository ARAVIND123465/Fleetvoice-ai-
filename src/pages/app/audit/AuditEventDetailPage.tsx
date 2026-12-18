import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { PermissionGuard } from '@/components/administration/permissions/PermissionGuard';
import { AuditEventDetail } from '@/components/audit/AuditEventDetail';
import { AuditSubNav } from '@/components/audit/AuditSubNav';
import { PageHeader } from '@/components/shared/PageHeader';
import { PermissionDenied } from '@/components/shared/PermissionDenied';
import { useAuditLogs } from '@/hooks/useAuditLogs';
import { usePermissions } from '@/hooks/usePermissions';
import { useAuditStore } from '@/stores/audit.store';

export default function AuditEventDetailPage(): JSX.Element {
  const { eventId } = useParams();
  const { activeWorkspace, workspaceEvents, workspaceReviewNotes, canAddReviewNote } =
    useAuditLogs();
  const { sessionUser, currentRoleDef } = usePermissions();
  const addReviewNote = useAuditStore((s) => s.addReviewNote);

  const event = workspaceEvents.find((e) => e.id === eventId) ?? null;

  return (
    <PermissionGuard
      permission="audit.view"
      fallback={<PermissionDenied moduleName="Audit Event Detail" />}
    >
      <div className="space-y-6">
        <PageHeader
          eyebrow="Audit Event Detail"
          title={event ? `Event ${event.id}` : 'Audit Event Not Found'}
          description={`Workspace-scoped immutable audit record preview for ${activeWorkspace.organizationName}.`}
          badgeLabel="Simulated · Append-Only"
          badgeTone="powder"
          actions={
            <Link
              to="/app/audit-logs"
              className="inline-flex items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3.5 py-2 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to Audit Logs
            </Link>
          }
        />
        <AuditSubNav />

        {!event ? (
          <section className="fv-card flex items-start gap-3 border-coral-deep/30 bg-coral-soft/20 p-6 text-xs text-navy">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-coral-deep" aria-hidden="true" />
            <div>
              <strong className="block text-sm font-semibold">
                Event Not Accessible in Active Workspace
              </strong>
              <p className="mt-1 text-navy-muted">
                Event <code>{eventId}</code> either does not exist or belongs to a different
                simulated workspace than <strong>{activeWorkspace.workspaceName}</strong>.
              </p>
            </div>
          </section>
        ) : (
          <AuditEventDetail
            event={event}
            allWorkspaceEvents={workspaceEvents}
            reviewNotes={workspaceReviewNotes}
            canReview={canAddReviewNote}
            onAddReviewNote={(note) => {
              addReviewNote({
                eventId: event.id,
                workspaceId: activeWorkspace.id,
                authorName: sessionUser.fullName,
                authorRole: currentRoleDef.name,
                note,
              });
            }}
          />
        )}
      </div>
    </PermissionGuard>
  );
}
