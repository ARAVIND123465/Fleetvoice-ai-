import { useState } from 'react';
import type {
  ApprovalDecisionType,
  ApprovalTimelineResponse,
  BackendApprovalRequest,
} from '../types/approval.types';
import { ApprovalCountdown } from './ApprovalCountdown';
import { ApprovalDecisionDialog } from './ApprovalDecisionDialog';
import { ApprovalStatusBadge } from './ApprovalStatusBadge';
import { ApprovalTimeline } from './ApprovalTimeline';
import { EscalationPanel } from './EscalationPanel';

export interface ApprovalDetailsProps {
  approval: BackendApprovalRequest;
  timeline?: ApprovalTimelineResponse | null;
  submitting: boolean;
  onApprove: (comment?: string) => void;
  onReject: (reason: string) => void;
  onRequestRevision: (feedback: string) => void;
  onEscalate?: (reason: string) => void;
}

export function ApprovalDetails({
  approval,
  timeline,
  submitting,
  onApprove,
  onReject,
  onRequestRevision,
  onEscalate,
}: ApprovalDetailsProps): JSX.Element {
  const [activeDialog, setActiveDialog] = useState<ApprovalDecisionType | null>(null);
  const canDecide = approval.status === 'PENDING';

  return (
    <div className="space-y-4">
      <div className="fv-card space-y-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="font-mono text-xs text-navy-muted">{approval.approval_id}</span>
            <h3 className="mt-1 font-display text-xl font-semibold text-navy">
              {approval.action_type}
            </h3>
            <p className="mt-1 text-sm text-navy-muted">{approval.action_description}</p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <ApprovalStatusBadge status={approval.status} />
            <span className="rounded-full bg-powder-soft px-2.5 py-0.5 text-[11px] font-semibold text-navy">
              Simulation Mode · v{approval.version}
            </span>
          </div>
        </div>

        <dl className="grid grid-cols-1 gap-3 rounded-xl bg-frost/70 p-3 text-xs sm:grid-cols-2">
          <div>
            <dt className="font-semibold text-navy-muted">Required Role</dt>
            <dd className="text-navy">{approval.required_approver_role.replace(/_/g, ' ')}</dd>
          </div>
          <div>
            <dt className="font-semibold text-navy-muted">Required Permission</dt>
            <dd className="font-mono text-navy">{approval.required_permission}</dd>
          </div>
          <div>
            <dt className="font-semibold text-navy-muted">Execution Status</dt>
            <dd className="font-semibold text-navy">
              {approval.execution_status.replace(/_/g, ' ')}
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-navy-muted">Expiration</dt>
            <dd>
              <ApprovalCountdown expiresAtEpoch={approval.expires_at_epoch} />
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-navy-muted">Expected Impact</dt>
            <dd className="text-navy">{approval.expected_impact}</dd>
          </div>
          <div>
            <dt className="font-semibold text-navy-muted">Action Fingerprint</dt>
            <dd className="font-mono text-[11px] text-navy-muted">{approval.action_fingerprint}</dd>
          </div>
        </dl>

        {canDecide && !activeDialog && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={submitting}
              onClick={() => setActiveDialog('APPROVE')}
              className="btn-primary px-4 py-2 text-xs disabled:opacity-50"
            >
              Approve (Sim)
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => setActiveDialog('REQUEST_REVISION')}
              className="rounded-xl border border-navy/15 bg-powder-soft px-4 py-2 text-xs font-semibold text-navy hover:bg-powder disabled:opacity-50"
            >
              Request Revision
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => setActiveDialog('REJECT')}
              className="rounded-xl border border-coral/35 bg-coral-soft px-4 py-2 text-xs font-semibold text-coral-ink hover:bg-coral/20 disabled:opacity-50"
            >
              Reject
            </button>
            {onEscalate && (
              <button
                type="button"
                disabled={submitting}
                onClick={() => onEscalate('Escalated from Approval Center UI for review.')}
                className="rounded-xl border border-navy/15 bg-surface px-4 py-2 text-xs font-semibold text-navy hover:bg-frost disabled:opacity-50"
              >
                Escalate
              </button>
            )}
          </div>
        )}

        {activeDialog && (
          <ApprovalDecisionDialog
            decision={activeDialog}
            actionType={approval.action_type}
            submitting={submitting}
            onCancel={() => setActiveDialog(null)}
            onConfirm={(note) => {
              if (activeDialog === 'APPROVE') onApprove(note || undefined);
              if (activeDialog === 'REJECT') onReject(note);
              if (activeDialog === 'REQUEST_REVISION') onRequestRevision(note);
              setActiveDialog(null);
            }}
          />
        )}
      </div>

      {timeline && (
        <div className="grid gap-4 lg:grid-cols-2">
          <ApprovalTimeline events={timeline.events} warning={timeline.in_memory_warning} />
          <EscalationPanel escalations={timeline.escalations} />
        </div>
      )}
    </div>
  );
}
