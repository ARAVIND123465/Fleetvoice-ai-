import { useMemo } from 'react';
import { ArrowRight, CheckCircle2, Clock, ShieldCheck, XCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApprovalsStore } from '@/stores/approvals.store';
import { useAuthStore } from '@/stores/auth.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { ApprovalQueue } from '@/components/approvals/ApprovalQueue';

export default function ApprovalsPage(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const actorName = useAuthStore((s) => s.user.fullName);
  const currentRole = useAuthStore((s) => s.user.role);

  const allRequests = useApprovalsStore((s) => s.requests);
  const decideApproval = useApprovalsStore((s) => s.decideApproval);

  const wsRequests = useMemo(
    () => allRequests.filter((r) => r.workspaceId === activeWorkspace.id),
    [allRequests, activeWorkspace.id],
  );

  const pendingCount = wsRequests.filter(
    (r) => r.status === 'Pending' || r.status === 'Revision requested',
  ).length;
  const approvedCount = wsRequests.filter((r) => r.status === 'Approved').length;
  const rejectedCount = wsRequests.filter(
    (r) => r.status === 'Rejected' || r.status === 'Expired',
  ).length;

  return (
    <PageContainer className="max-w-[1360px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Human Governance`}
        title="Approval Center"
        description="Authorize, request revision, or reject proposed replacement vehicle dispatches, roadside recovery plans, expenses, and customer ETA advisories."
        badgeLabel={`Role: ${currentRole} · Simulated`}
        badgeTone={pendingCount > 0 ? 'coral' : 'success'}
        actions={
          <Link
            to="/app/incidents"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            Incident Command Center
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
        <div className="fv-card p-4">
          <span className="inline-flex items-center gap-1 font-bold uppercase text-navy-muted">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Total Requests
          </span>
          <strong className="mt-1 block font-display text-2xl font-semibold text-navy">
            {wsRequests.length}
          </strong>
        </div>
        <div className="fv-card p-4">
          <span className="inline-flex items-center gap-1 font-bold uppercase text-coral-ink">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            Pending Review
          </span>
          <strong className="mt-1 block font-display text-2xl font-semibold text-coral-ink">
            {pendingCount}
          </strong>
        </div>
        <div className="fv-card p-4">
          <span className="inline-flex items-center gap-1 font-bold uppercase text-success">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            Approved
          </span>
          <strong className="mt-1 block font-display text-2xl font-semibold text-navy">
            {approvedCount}
          </strong>
        </div>
        <div className="fv-card p-4">
          <span className="inline-flex items-center gap-1 font-bold uppercase text-navy-muted">
            <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
            Rejected / Expired
          </span>
          <strong className="mt-1 block font-display text-2xl font-semibold text-navy">
            {rejectedCount}
          </strong>
        </div>
      </div>

      <ApprovalQueue
        requests={wsRequests}
        currentRole={currentRole}
        onDecide={(approvalId, action, reasonOrNote) =>
          decideApproval({
            approvalId,
            action,
            decidedBy: actorName,
            role: currentRole,
            reasonOrNote,
          })
        }
      />
    </PageContainer>
  );
}
