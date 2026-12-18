import { groupCorrelatedEvents } from '@/services/audit.service';
import type { AuditEvent } from '@/types/audit.types';
import { AuditActivityTimeline } from './AuditActivityTimeline';

export function AuditCorrelationViewer({
  allWorkspaceEvents,
  correlationId,
  highlightEventId,
}: {
  allWorkspaceEvents: ReadonlyArray<AuditEvent>;
  correlationId: string;
  highlightEventId?: string;
}): JSX.Element {
  const correlated = groupCorrelatedEvents(allWorkspaceEvents, correlationId);

  return (
    <section className="fv-card space-y-3 p-5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy/10 pb-2.5">
        <div>
          <strong className="font-display text-base font-semibold text-navy">
            Correlated Operational Chain · <code className="text-coral-deep">{correlationId}</code>
          </strong>
          <p className="text-[11px] text-navy-muted">
            Explicitly separates Proposed → Approved → Executed (Simulated) → Verified stages. Human
            approval alone never counts as completed execution.
          </p>
        </div>
        <span className="rounded-lg bg-powder-soft px-2.5 py-1 font-mono font-semibold text-navy">
          {correlated.length} linked step(s)
        </span>
      </div>

      <AuditActivityTimeline events={correlated} highlightEventId={highlightEventId} />
    </section>
  );
}
