import { AlertTriangle, CheckCircle2, Clock, ShieldCheck } from 'lucide-react';
import type { ApprovalStatisticsResponse } from '../types/approval.types';

export interface ApprovalStatisticsProps {
  stats: ApprovalStatisticsResponse;
}

export function ApprovalStatistics({ stats }: ApprovalStatisticsProps): JSX.Element {
  return (
    <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4" aria-label="Approval statistics">
      <div className="fv-card p-4">
        <span className="inline-flex items-center gap-1 font-bold uppercase text-navy-muted">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Total
        </span>
        <strong className="mt-1 block font-display text-2xl font-semibold text-navy">
          {stats.total}
        </strong>
      </div>
      <div className="fv-card p-4">
        <span className="inline-flex items-center gap-1 font-bold uppercase text-coral-ink">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          Pending
        </span>
        <strong className="mt-1 block font-display text-2xl font-semibold text-coral-ink">
          {stats.pending}
        </strong>
      </div>
      <div className="fv-card p-4">
        <span className="inline-flex items-center gap-1 font-bold uppercase text-success">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          Executed (Sim)
        </span>
        <strong className="mt-1 block font-display text-2xl font-semibold text-navy">
          {stats.executed}
        </strong>
      </div>
      <div className="fv-card p-4">
        <span className="inline-flex items-center gap-1 font-bold uppercase text-navy-muted">
          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
          Escalated
        </span>
        <strong className="mt-1 block font-display text-2xl font-semibold text-navy">
          {stats.escalated}
        </strong>
      </div>
    </div>
  );
}
