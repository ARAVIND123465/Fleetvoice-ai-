import type { ApprovalAuditEvent } from '../types/approval.types';

export interface ApprovalTimelineProps {
  events: ApprovalAuditEvent[];
  warning?: string;
}

export function ApprovalTimeline({ events, warning }: ApprovalTimelineProps): JSX.Element {
  return (
    <div className="fv-card space-y-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-sm font-semibold text-navy">Approval Audit Timeline</h4>
        <span className="rounded-full bg-frost px-2 py-0.5 text-[11px] font-semibold text-navy-muted">
          In-Memory · Simulated
        </span>
      </div>
      {warning && <p className="text-[11px] text-navy-muted">{warning}</p>}
      {events.length === 0 ? (
        <p className="text-xs text-navy-muted">No audit events recorded yet.</p>
      ) : (
        <ol className="space-y-2">
          {events.map((evt) => (
            <li
              key={evt.event_id}
              className="rounded-xl border border-navy/10 bg-frost/60 p-2.5 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-1">
                <strong className="text-navy">{evt.event_type.replace(/_/g, ' ')}</strong>
                <span className="font-mono text-[11px] text-navy-muted">{evt.timestamp}</span>
              </div>
              <p className="mt-1 text-navy-muted">{evt.summary}</p>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
