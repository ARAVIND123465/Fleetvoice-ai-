import { useState } from 'react';
import { Check, Play, RefreshCw, ShieldAlert, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { canRoleDecideApproval } from '@/services/mockApproval.service';
import type { ApprovalRequest } from '@/types/approval.types';
import type { OrganizationRole } from '@/types/workspace.types';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { ApprovalDecisionDialog } from './ApprovalDecisionDialog';

const APPROVERS = ['Deepak K.', 'Meera S.', 'Ananya R.', 'Aravindhan R.'];

interface ApprovalDetailPanelProps {
  request: ApprovalRequest;
  currentRole: OrganizationRole;
  onDecide: (
    approvalId: string,
    action: 'Approved' | 'Rejected' | 'Revision requested',
    reasonOrNote: string,
  ) => { ok: boolean; error?: string };
  onReassign: (approvalId: string, newApprover: string) => void;
  onExecuteApproved: (
    approvalId: string,
    simulateFailure?: boolean,
  ) => { ok: boolean; outcomeMessage: string };
}

export function ApprovalDetailPanel({
  request,
  currentRole,
  onDecide,
  onReassign,
  onExecuteApproved,
}: ApprovalDetailPanelProps): JSX.Element {
  const [dialogAction, setDialogAction] = useState<
    'Approved' | 'Rejected' | 'Revision requested' | null
  >(null);
  const [reassignTarget, setReassignTarget] = useState(request.assignedApprover);
  const [execBanner, setExecBanner] = useState<{ ok: boolean; message: string } | null>(null);

  const authCheck = canRoleDecideApproval(currentRole, request);
  const isActionable = request.status === 'Pending' || request.status === 'Revision requested';

  return (
    <div className="space-y-5 text-xs">
      {!authCheck.authorized && isActionable ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-2xl border border-coral-deep/35 bg-coral-soft/55 p-4 font-semibold text-coral-ink"
        >
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <strong>Demonstration Role Restriction:</strong> {authCheck.reason}
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.35fr_1fr]">
        <div className="fv-card space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <StatusBadge
              tone={
                request.status === 'Approved'
                  ? 'success'
                  : request.status === 'Rejected' || request.status === 'Expired'
                    ? 'coral'
                    : 'powder'
              }
            >
              {request.status}
            </StatusBadge>
            <span className="font-mono text-navy-muted">
              Deadline: {request.deadlineTimestamp} ({request.remainingMinutesToDeadline}m left)
            </span>
          </div>

          <div>
            <h2 className="font-display text-xl font-semibold text-navy">
              Requested Action &amp; Business Justification
            </h2>
            <p className="mt-1 font-semibold text-navy">{request.requestedAction}</p>
            <p className="mt-2 leading-relaxed text-navy-muted">{request.businessJustification}</p>
          </div>

          <dl className="grid grid-cols-2 gap-3 rounded-2xl border border-navy/10 bg-frost/65 p-4">
            <div>
              <dt className="text-navy-muted">Related Incident</dt>
              <dd className="font-mono font-bold text-navy">
                <Link
                  to={`/app/incidents/${request.relatedIncidentId}`}
                  className="hover:underline"
                >
                  {request.relatedIncidentId}
                </Link>
              </dd>
            </div>
            <div>
              <dt className="text-navy-muted">Related Shipment</dt>
              <dd className="font-mono font-bold text-navy">
                {request.relatedShipmentId ? (
                  <Link
                    to={`/app/shipments/${request.relatedShipmentId}`}
                    className="hover:underline"
                  >
                    {request.relatedShipmentId}
                  </Link>
                ) : (
                  'Unlinked'
                )}
              </dd>
            </div>
            <div>
              <dt className="text-navy-muted">Estimated Mock Cost</dt>
              <dd className="font-mono font-bold text-navy">
                {request.estimatedCostInr !== null ? `INR ${request.estimatedCostInr}` : 'N/A'}
              </dd>
            </div>
            <div>
              <dt className="text-navy-muted">Assigned Approver</dt>
              <dd className="font-semibold text-navy">{request.assignedApprover}</dd>
            </div>
          </dl>

          <div className="space-y-1.5">
            <strong className="text-navy">Supporting Records &amp; Dependencies</strong>
            <ul className="list-disc space-y-0.5 pl-4 text-navy-muted">
              {request.supportingRecords.map((r) => (
                <li key={r}>{r}</li>
              ))}
              {request.risksAndDependencies.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          </div>

          {isActionable ? (
            <div className="flex flex-wrap items-center gap-2 border-t border-navy/10 pt-3">
              <button
                type="button"
                disabled={!authCheck.authorized}
                onClick={() => setDialogAction('Approved')}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-navy px-4 font-semibold text-frost hover:bg-navy-mid disabled:opacity-45"
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Approve Action
              </button>
              <button
                type="button"
                disabled={!authCheck.authorized}
                onClick={() => setDialogAction('Revision requested')}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-frost px-3.5 font-semibold text-navy hover:bg-powder-soft disabled:opacity-45"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Request Revision
              </button>
              <button
                type="button"
                disabled={!authCheck.authorized}
                onClick={() => setDialogAction('Rejected')}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-coral-deep/35 bg-coral-soft px-4 font-semibold text-coral-ink disabled:opacity-45"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Reject Request
              </button>
            </div>
          ) : null}
        </div>

        <div className="space-y-4">
          <section className="dark-surface rounded-card border border-navy bg-navy p-5 text-frost">
            <div className="flex items-center justify-between gap-2">
              <strong className="font-display text-base font-semibold text-frost">
                Execution Record (Separate from Approval)
              </strong>
              <StatusBadge
                tone={
                  request.executionRecord.status === 'Completed (Simulated)'
                    ? 'success'
                    : request.executionRecord.status === 'Failed (Simulated)'
                      ? 'coral'
                      : 'powder'
                }
              >
                {request.executionRecord.status}
              </StatusBadge>
            </div>
            <p className="mt-2 text-powder">{request.executionRecord.outcomeMessage}</p>

            {execBanner ? (
              <div
                role="status"
                className={`mt-3 rounded-xl px-3 py-2 font-semibold ${
                  execBanner.ok ? 'bg-success-soft text-success' : 'bg-coral-soft text-coral-ink'
                }`}
              >
                {execBanner.message}
              </div>
            ) : null}

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={
                  request.status !== 'Approved' ||
                  request.executionRecord.status === 'Completed (Simulated)'
                }
                onClick={() => {
                  const res = onExecuteApproved(request.id, false);
                  setExecBanner({ ok: res.ok, message: res.outcomeMessage });
                }}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl bg-coral px-3.5 font-bold text-navy disabled:opacity-40"
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                Execute Approved Action (Simulated)
              </button>
              <button
                type="button"
                disabled={request.status !== 'Approved'}
                onClick={() => {
                  const res = onExecuteApproved(request.id, true);
                  setExecBanner({ ok: res.ok, message: res.outcomeMessage });
                }}
                className="inline-flex min-h-[34px] items-center rounded-xl border border-frost/20 px-3 font-semibold text-frost disabled:opacity-40"
              >
                Simulate Execution Failure
              </button>
            </div>
          </section>

          <div className="fv-card space-y-3 p-4">
            <strong className="font-display text-base font-semibold text-navy">
              Reassign &amp; Decision Audit Trail
            </strong>
            <div className="flex gap-2">
              <select
                aria-label="Reassign approver"
                value={reassignTarget}
                onChange={(e) => setReassignTarget(e.target.value)}
                className="h-8 flex-1 rounded-lg border border-navy/15 bg-frost px-2 text-navy"
              >
                {APPROVERS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => onReassign(request.id, reassignTarget)}
                className="rounded-lg border border-navy/15 bg-surface px-3 font-semibold text-navy hover:bg-powder-soft"
              >
                Reassign
              </button>
            </div>

            {request.decisions.length === 0 ? (
              <p className="text-navy-muted">No approval decisions recorded yet.</p>
            ) : (
              <ul className="space-y-2">
                {request.decisions.map((d) => (
                  <li key={d.id} className="rounded-xl border border-navy/10 bg-frost/60 p-2.5">
                    <div className="flex justify-between font-bold text-navy">
                      <span>
                        {d.decision} by {d.decidedBy} ({d.deciderRole})
                      </span>
                      <span className="font-mono text-[10px] text-navy-muted">{d.timestamp}</span>
                    </div>
                    <p className="mt-1 text-navy-muted">{d.reasonOrNote}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <ApprovalDecisionDialog
        request={request}
        pendingAction={dialogAction}
        onClose={() => setDialogAction(null)}
        onSubmitDecision={(reason) => {
          if (!dialogAction) return { ok: false, error: 'Missing decision.' };
          return onDecide(request.id, dialogAction, reason);
        }}
      />
    </div>
  );
}
