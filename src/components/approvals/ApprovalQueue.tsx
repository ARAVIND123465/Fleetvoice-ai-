import { useMemo, useState } from 'react';
import { Check, Eye, ShieldCheck, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { APPROVAL_CATEGORIES, APPROVAL_STATUSES } from '@/data/approvals.mock';
import { canRoleDecideApproval } from '@/services/mockApproval.service';
import type { ApprovalCategory, ApprovalRequest, ApprovalStatus } from '@/types/approval.types';
import type { OrganizationRole } from '@/types/workspace.types';
import { EmptyState } from '@/components/shared/EmptyState';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { ApprovalDecisionDialog } from './ApprovalDecisionDialog';

interface ApprovalQueueProps {
  requests: ReadonlyArray<ApprovalRequest>;
  currentRole: OrganizationRole;
  onDecide: (
    approvalId: string,
    action: 'Approved' | 'Rejected' | 'Revision requested',
    reasonOrNote: string,
  ) => { ok: boolean; error?: string };
}

export function ApprovalQueue({
  requests,
  currentRole,
  onDecide,
}: ApprovalQueueProps): JSX.Element {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | ApprovalCategory>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | ApprovalStatus>('All');
  const [sortBy, setSortBy] = useState<'priority' | 'deadline'>('priority');
  const [dialogState, setDialogState] = useState<{
    request: ApprovalRequest;
    action: 'Approved' | 'Rejected' | 'Revision requested';
  } | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const priRank = { Critical: 0, High: 1, Medium: 2, Low: 3 };
    return [...requests]
      .filter((r) => {
        if (categoryFilter !== 'All' && r.category !== categoryFilter) return false;
        if (statusFilter !== 'All' && r.status !== statusFilter) return false;
        if (!q) return true;
        return (
          r.id.toLowerCase().includes(q) ||
          r.title.toLowerCase().includes(q) ||
          r.relatedIncidentId.toLowerCase().includes(q) ||
          (r.relatedShipmentId?.toLowerCase().includes(q) ?? false) ||
          r.assignedApprover.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'deadline')
          return a.remainingMinutesToDeadline - b.remainingMinutesToDeadline;
        return priRank[a.priority] - priRank[b.priority];
      });
  }, [requests, categoryFilter, statusFilter, search, sortBy]);

  return (
    <div className="space-y-4 text-xs">
      <div className="fv-card grid grid-cols-1 gap-2.5 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search approval requests"
          placeholder="Search approval ID, title, incident, approver..."
          className="min-h-[36px] rounded-xl border border-navy/15 bg-frost/60 px-3 text-navy outline-none focus-visible:border-coral"
        />
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as 'All' | ApprovalCategory)}
          aria-label="Filter approvals by category"
          className="min-h-[36px] rounded-xl border border-navy/15 bg-frost/60 px-2.5 font-semibold text-navy"
        >
          <option value="All">All Approval Categories</option>
          {APPROVAL_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'All' | ApprovalStatus)}
          aria-label="Filter approvals by status"
          className="min-h-[36px] rounded-xl border border-navy/15 bg-frost/60 px-2.5 font-semibold text-navy"
        >
          <option value="All">All Statuses</option>
          {APPROVAL_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'priority' | 'deadline')}
          aria-label="Sort approval requests"
          className="min-h-[36px] rounded-xl border border-navy/15 bg-frost/60 px-2.5 font-semibold text-navy"
        >
          <option value="priority">Sort: Priority</option>
          <option value="deadline">Sort: Shortest Deadline</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No approval requests match filters"
          description="Clear approval category or status filters to inspect pending and historical sign-offs."
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((req) => {
            const auth = canRoleDecideApproval(currentRole, req);
            const actionable = req.status === 'Pending' || req.status === 'Revision requested';

            return (
              <article key={req.id} className="fv-card p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono font-bold text-navy">{req.id}</span>
                      <StatusBadge tone={req.priority === 'Critical' ? 'coral' : 'powder'}>
                        {req.priority}
                      </StatusBadge>
                      <StatusBadge
                        tone={
                          req.status === 'Approved'
                            ? 'success'
                            : req.status === 'Rejected' || req.status === 'Expired'
                              ? 'coral'
                              : 'navy'
                        }
                      >
                        {req.status}
                      </StatusBadge>
                      <span className="text-[11px] font-semibold text-navy-muted">
                        {req.category} · Approver: {req.assignedApprover}
                      </span>
                    </div>

                    <h3 className="mt-1.5 font-display text-base font-semibold text-navy">
                      {req.title}
                    </h3>
                    <p className="mt-0.5 text-navy-muted">{req.description}</p>
                    <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-navy-muted">
                      <span>Incident: {req.relatedIncidentId}</span>
                      <span>Shipment: {req.relatedShipmentId ?? 'N/A'}</span>
                      <span>
                        Est. Cost:{' '}
                        {req.estimatedCostInr !== null ? `INR ${req.estimatedCostInr}` : 'N/A'}
                      </span>
                      <span>Execution: {req.executionRecord.status}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <Link
                      to={`/app/approvals/${req.id}`}
                      className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-navy/15 bg-frost px-3 font-semibold text-navy hover:bg-powder-soft"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      Review
                    </Link>

                    {actionable ? (
                      <>
                        <button
                          type="button"
                          disabled={!auth.authorized}
                          onClick={() => setDialogState({ request: req, action: 'Approved' })}
                          title={auth.authorized ? 'Approve action' : auth.reason}
                          className="inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-navy px-3 font-semibold text-frost hover:bg-navy-mid disabled:opacity-45"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          Approve
                        </button>
                        <button
                          type="button"
                          disabled={!auth.authorized}
                          onClick={() => setDialogState({ request: req, action: 'Rejected' })}
                          title={auth.authorized ? 'Reject action' : auth.reason}
                          className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-coral-deep/35 bg-coral-soft px-3 font-semibold text-coral-ink disabled:opacity-45"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                          Reject
                        </button>
                      </>
                    ) : null}
                  </div>
                </div>

                {!auth.authorized && actionable ? (
                  <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-coral-ink">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    {auth.reason}
                  </p>
                ) : null}
              </article>
            );
          })}
        </div>
      )}

      <ApprovalDecisionDialog
        request={dialogState?.request ?? null}
        pendingAction={dialogState?.action ?? null}
        onClose={() => setDialogState(null)}
        onSubmitDecision={(reason) => {
          if (!dialogState) return { ok: false, error: 'No pending request.' };
          return onDecide(dialogState.request.id, dialogState.action, reason);
        }}
      />
    </div>
  );
}
