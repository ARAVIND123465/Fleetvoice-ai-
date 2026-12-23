import type { ApprovalLifecycleStatus } from '../types/approval.types';

const STATUS_STYLES: Record<ApprovalLifecycleStatus, string> = {
  CREATED: 'bg-powder-soft text-navy border-powder/60',
  PENDING: 'bg-coral-soft text-coral-ink border-coral/30',
  APPROVED: 'bg-powder-soft text-navy border-navy/20',
  REJECTED: 'bg-coral-soft text-coral-ink border-coral/40',
  REVISION_REQUESTED: 'bg-powder-soft text-navy border-powder',
  EXPIRED: 'bg-frost text-navy-muted border-navy/15',
  CANCELLED: 'bg-frost text-navy-muted border-navy/15',
  INVALIDATED: 'bg-frost text-navy-muted border-navy/20',
  EXECUTING: 'bg-powder-soft text-navy border-navy/25',
  EXECUTED: 'bg-surface text-success border-success/30',
  EXECUTION_FAILED: 'bg-coral-soft text-coral-ink border-coral/40',
};

export interface ApprovalStatusBadgeProps {
  status: ApprovalLifecycleStatus;
}

export function ApprovalStatusBadge({ status }: ApprovalStatusBadgeProps): JSX.Element {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLES[status]}`}
    >
      {status.replace(/_/g, ' ')}
    </span>
  );
}
