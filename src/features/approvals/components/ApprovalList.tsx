import type { BackendApprovalRequest } from '../types/approval.types';
import { ApprovalCard } from './ApprovalCard';

export interface ApprovalListProps {
  approvals: BackendApprovalRequest[];
  selectedId: string | null;
  onSelect: (approvalId: string) => void;
}

export function ApprovalList({ approvals, selectedId, onSelect }: ApprovalListProps): JSX.Element {
  if (approvals.length === 0) {
    return (
      <div className="fv-card p-6 text-center text-sm text-navy-muted">
        No approval requests match the current filters in simulation mode.
      </div>
    );
  }

  return (
    <div className="grid gap-3" role="list" aria-label="Approval requests list">
      {approvals.map((item) => (
        <div key={item.approval_id} role="listitem">
          <ApprovalCard
            approval={item}
            selected={selectedId === item.approval_id}
            onSelect={onSelect}
          />
        </div>
      ))}
    </div>
  );
}
