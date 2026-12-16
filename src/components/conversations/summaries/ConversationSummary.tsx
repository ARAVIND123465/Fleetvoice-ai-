import { AlertCircle, CheckCircle2, Clock, XCircle } from 'lucide-react';
import type { ConversationSummary as ConversationSummaryModel } from '@/types/call.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface ConversationSummaryProps {
  summary: ConversationSummaryModel;
}

export function ConversationSummary({ summary }: ConversationSummaryProps): JSX.Element {
  return (
    <div className="space-y-4 rounded-2xl border border-navy/10 bg-frost/70 p-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong className="text-sm font-bold text-navy">
          Structured AI Conversation Summary (Simulated Fixture)
        </strong>
        <StatusBadge
          tone={
            summary.driverVerificationStatus === 'Verified'
              ? 'success'
              : summary.driverVerificationStatus === 'Failed'
                ? 'coral'
                : 'powder'
          }
        >
          Verification: {summary.driverVerificationStatus}
        </StatusBadge>
      </div>

      <p className="rounded-xl border border-navy/10 bg-surface p-3 leading-relaxed text-navy">
        <strong>Main Issue ({summary.purpose}):</strong> {summary.mainIssue}
      </p>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-navy/10 bg-surface p-3">
          <strong className="block text-navy">Actions Proposed (Pending Execution)</strong>
          {summary.actionsProposed.length === 0 ? (
            <span className="mt-1 block text-navy-muted">None</span>
          ) : (
            <ul className="mt-1 list-disc space-y-0.5 pl-4 text-navy-muted">
              {summary.actionsProposed.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-navy/10 bg-surface p-3">
          <strong className="flex items-center gap-1 text-success">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            Actions Successfully Completed
          </strong>
          {summary.actionsSucceeded.length === 0 ? (
            <span className="mt-1 block text-navy-muted">None</span>
          ) : (
            <ul className="mt-1 list-disc space-y-0.5 pl-4 text-navy">
              {summary.actionsSucceeded.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-navy/10 bg-surface p-3">
          <strong className="flex items-center gap-1 text-coral-deep">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            Actions Awaiting Approval
          </strong>
          {summary.actionsAwaitingApproval.length === 0 ? (
            <span className="mt-1 block text-navy-muted">None</span>
          ) : (
            <ul className="mt-1 list-disc space-y-0.5 pl-4 text-navy">
              {summary.actionsAwaitingApproval.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-navy/10 bg-surface p-3">
          <strong className="flex items-center gap-1 text-coral-ink">
            <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
            Failed Actions
          </strong>
          {summary.actionsFailed.length === 0 ? (
            <span className="mt-1 block text-navy-muted">None</span>
          ) : (
            <ul className="mt-1 list-disc space-y-0.5 pl-4 text-coral-deep">
              {summary.actionsFailed.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <dl className="grid grid-cols-1 gap-2 rounded-xl border border-navy/10 bg-surface p-3 sm:grid-cols-2">
        <div>
          <dt className="text-navy-muted">Shipment Identification</dt>
          <dd className="font-mono font-bold text-navy">{summary.shipmentId}</dd>
        </div>
        <div>
          <dt className="text-navy-muted">Information Collected</dt>
          <dd className="font-medium text-navy">
            {summary.informationCollected.length > 0
              ? summary.informationCollected.join(', ')
              : 'None captured'}
          </dd>
        </div>
        {summary.escalationReason ? (
          <div className="sm:col-span-2">
            <dt className="flex items-center gap-1 font-semibold text-coral-deep">
              <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" /> Escalation Reason
            </dt>
            <dd className="text-navy">{summary.escalationReason}</dd>
          </div>
        ) : null}
        <div>
          <dt className="text-navy-muted">Final Operational Outcome</dt>
          <dd className="font-bold text-navy">{summary.finalOutcome}</dd>
        </div>
        <div>
          <dt className="text-navy-muted">Recommended Follow-Up</dt>
          <dd className="font-medium text-navy">{summary.recommendedFollowUp}</dd>
        </div>
      </dl>
    </div>
  );
}
