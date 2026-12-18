import { CheckCircle2, Clock, Sparkles, XCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { IncidentEvent } from '@/types/incident.types';
import { EmptyState } from '@/components/shared/EmptyState';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface IncidentTimelineProps {
  events: ReadonlyArray<IncidentEvent>;
}

export function IncidentTimeline({ events }: IncidentTimelineProps): JSX.Element {
  if (events.length === 0) {
    return (
      <EmptyState
        title="No immutable timeline events yet"
        description="Status transitions, tool validations, recovery plans, and approvals append here chronologically."
      />
    );
  }

  return (
    <ol aria-label="Incident chronological timeline" className="space-y-3 text-xs">
      {events.map((evt) => {
        const tone =
          evt.actionOutcome === 'Failed'
            ? 'coral'
            : evt.actionOutcome === 'Completed' || evt.actionOutcome === 'Approved'
              ? 'success'
              : 'powder';

        const Icon =
          evt.actionOutcome === 'Failed'
            ? XCircle
            : evt.actionOutcome === 'Completed' || evt.actionOutcome === 'Approved'
              ? CheckCircle2
              : evt.source === 'AI Intelligence Engine'
                ? Sparkles
                : Clock;

        return (
          <li key={evt.id} className="fv-card p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-frost text-navy">
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <div>
                  <strong className="text-navy">{evt.eventType}</strong>
                  <div className="text-[11px] text-navy-muted">
                    {evt.actor} · {evt.source}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge tone={tone}>{evt.actionOutcome}</StatusBadge>
                <span className="font-mono text-[11px] text-navy-muted">{evt.timestamp}</span>
              </div>
            </div>

            <p className="mt-2 leading-relaxed text-navy-muted">{evt.description}</p>

            <div className="mt-2.5 flex flex-wrap gap-3 text-[11px]">
              {evt.previousStatus && evt.updatedStatus ? (
                <span className="font-mono font-semibold text-navy">
                  {evt.previousStatus} → {evt.updatedStatus}
                </span>
              ) : null}
              {evt.relatedToolExecutionId ? (
                <span className="font-mono text-navy-muted">
                  Tool: {evt.relatedToolExecutionId}
                </span>
              ) : null}
              {evt.relatedApprovalId ? (
                <Link
                  to={`/app/approvals/${evt.relatedApprovalId}`}
                  className="font-mono font-bold text-powder-deep hover:underline"
                >
                  Approval {evt.relatedApprovalId} →
                </Link>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
