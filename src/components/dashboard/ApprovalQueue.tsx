import { useMemo, useState } from 'react';
import { Check, Eye, ShieldCheck, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth.store';
import { useDashboardStore } from '@/stores/dashboard.store';
import type { ApprovalRequestItem } from '@/types/dashboard.types';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { ApprovalConfirmationDialog } from './ApprovalConfirmationDialog';
import { DashboardEmptyState } from './DashboardEmptyState';

interface ApprovalQueueProps {
  workspaceId: string;
}

export function ApprovalQueue({ workspaceId }: ApprovalQueueProps): JSX.Element {
  const approvals = useDashboardStore((s) => s.approvals);
  const regionFilter = useDashboardStore((s) => s.regionFilter);
  const decideApproval = useDashboardStore((s) => s.decideApproval);
  const operatorName = useAuthStore((s) => s.user.fullName);

  const [confirmState, setConfirmState] = useState<{
    request: ApprovalRequestItem;
    decision: 'Approved' | 'Rejected';
  } | null>(null);
  const [detailRequest, setDetailRequest] = useState<ApprovalRequestItem | null>(null);

  const scopedApprovals = useMemo(
    () =>
      approvals.filter(
        (item) =>
          item.workspaceId === workspaceId &&
          (regionFilter === 'All Regions' || item.region === regionFilter),
      ),
    [approvals, workspaceId, regionFilter],
  );

  const pendingCount = scopedApprovals.filter((a) => a.decisionStatus === 'Pending').length;

  return (
    <section
      id="approval-center"
      aria-label="Human approval center preview"
      className="fv-card flex flex-col gap-4 p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-coral-deep" aria-hidden="true" />
            <h2 className="font-display text-xl font-semibold text-navy">Human Approval Center</h2>
            <StatusBadge tone={pendingCount > 0 ? 'coral' : 'success'}>
              {pendingCount} Pending
            </StatusBadge>
          </div>
          <p className="mt-1 text-xs text-navy-muted">
            Simulated operator sign-off queue. Approvals require explicit confirmation.
          </p>
        </div>

        <Link
          to="/app/approvals"
          className="text-xs font-bold text-navy hover:text-coral-deep hover:underline"
        >
          Open Approval Center →
        </Link>
      </div>

      {scopedApprovals.length === 0 ? (
        <DashboardEmptyState
          title="No approval requests in view"
          description="No simulated approval items exist for this workspace and region filter."
        />
      ) : (
        <div className="space-y-3">
          {scopedApprovals.map((req) => (
            <div key={req.id} className="rounded-2xl border border-navy/10 bg-frost/75 p-4 text-xs">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono font-bold text-navy">{req.id}</span>
                    <StatusBadge tone={req.priority === 'Critical' ? 'coral' : 'powder'}>
                      {req.priority}
                    </StatusBadge>
                    <StatusBadge
                      tone={
                        req.decisionStatus === 'Approved'
                          ? 'success'
                          : req.decisionStatus === 'Rejected'
                            ? 'coral'
                            : 'navy'
                      }
                    >
                      {req.decisionStatus}
                    </StatusBadge>
                    <span className="text-[11px] text-navy-muted">
                      Incident {req.relatedIncidentId} · {req.createdTime}
                    </span>
                  </div>

                  <h3 className="mt-1.5 text-sm font-bold text-navy">{req.requestTitle}</h3>
                  <p className="mt-1 text-navy-muted">{req.description}</p>
                </div>

                <button
                  type="button"
                  onClick={() => setDetailRequest(req)}
                  className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-navy/15 bg-surface px-2.5 text-[11px] font-bold text-navy hover:bg-powder-soft"
                >
                  <Eye className="h-3 w-3" aria-hidden="true" />
                  View Details
                </button>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-navy/10 pt-2.5">
                <span className="text-[11px] text-navy-muted">
                  Requested by <strong className="text-navy">{req.requestingAgent}</strong> ·{' '}
                  {req.operationalImpact}
                </span>

                {req.decisionStatus === 'Pending' ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmState({ request: req, decision: 'Approved' })}
                      className="inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-navy px-3 text-[11px] font-semibold text-frost hover:bg-navy-mid"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmState({ request: req, decision: 'Rejected' })}
                      className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-coral-deep/30 bg-coral-soft px-3 text-[11px] font-semibold text-coral-ink hover:bg-coral-soft/80"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      Reject
                    </button>
                  </div>
                ) : (
                  <span className="text-[11px] font-bold text-navy">
                    {req.decisionStatus} by {req.decidedBy} (Simulated)
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <ApprovalConfirmationDialog
        request={confirmState?.request ?? null}
        pendingDecision={confirmState?.decision ?? null}
        onCancel={() => setConfirmState(null)}
        onConfirm={() => {
          if (confirmState) {
            decideApproval(confirmState.request.id, confirmState.decision, operatorName);
            setConfirmState(null);
          }
        }}
      />

      <Dialog
        open={Boolean(detailRequest)}
        onOpenChange={(o) => (!o ? setDetailRequest(null) : undefined)}
      >
        <DialogContent className="max-w-[480px]">
          {detailRequest ? (
            <>
              <div className="mb-2">
                <StatusBadge tone="powder">{detailRequest.id} · Simulated</StatusBadge>
              </div>
              <DialogTitle>{detailRequest.requestTitle}</DialogTitle>
              <DialogDescription>{detailRequest.description}</DialogDescription>
              <dl className="mt-4 space-y-2 rounded-2xl border border-navy/10 bg-frost/70 p-4 text-xs">
                <div className="flex justify-between gap-2">
                  <dt className="text-navy-muted">Related Incident</dt>
                  <dd className="font-bold text-navy">{detailRequest.relatedIncidentId}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-navy-muted">Requesting AI Agent</dt>
                  <dd className="font-semibold text-navy">{detailRequest.requestingAgent}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-navy-muted">Priority</dt>
                  <dd className="font-semibold text-navy">{detailRequest.priority}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-navy-muted">Operational Impact</dt>
                  <dd className="font-semibold text-navy">{detailRequest.operationalImpact}</dd>
                </div>
              </dl>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </section>
  );
}
