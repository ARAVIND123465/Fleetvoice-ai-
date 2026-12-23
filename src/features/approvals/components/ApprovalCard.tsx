import type { BackendApprovalRequest } from '../types/approval.types';
import { ApprovalCountdown } from './ApprovalCountdown';
import { ApprovalStatusBadge } from './ApprovalStatusBadge';

export interface ApprovalCardProps {
  approval: BackendApprovalRequest;
  onSelect: (approvalId: string) => void;
  selected?: boolean;
}

export function ApprovalCard({
  approval,
  onSelect,
  selected = false,
}: ApprovalCardProps): JSX.Element {
  return (
    <button
      type="button"
      onClick={() => onSelect(approval.approval_id)}
      className={`fv-card w-full p-4 text-left transition ${
        selected ? 'border-navy/40 bg-powder-soft/40' : 'hover:border-powder'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-xs font-semibold text-navy-muted">
          {approval.approval_id}
        </span>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-frost px-2 py-0.5 text-[11px] font-semibold uppercase text-navy-muted">
            Simulated
          </span>
          <ApprovalStatusBadge status={approval.status} />
        </div>
      </div>
      <h3 className="mt-2 text-sm font-semibold text-navy">{approval.action_type}</h3>
      <p className="mt-1 line-clamp-2 text-xs text-navy-muted">{approval.action_description}</p>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-navy-muted">
        <span>Role: {approval.required_approver_role.replace(/_/g, ' ')}</span>
        {approval.status === 'PENDING' && (
          <ApprovalCountdown expiresAtEpoch={approval.expires_at_epoch} />
        )}
      </div>
    </button>
  );
}
