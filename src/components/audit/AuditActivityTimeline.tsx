import { Link } from 'react-router-dom';
import type { AuditEvent } from '@/types/audit.types';
import { AuditOutcomeBadge } from './AuditOutcomeBadge';

export function AuditActivityTimeline({
  events,
  highlightEventId,
}: {
  events: ReadonlyArray<AuditEvent>;
  highlightEventId?: string;
}): JSX.Element {
  return (
    <ol className="space-y-2.5 text-xs">
      {events.map((ev, idx) => (
        <li
          key={ev.id}
          className={`flex flex-wrap items-start justify-between gap-2 rounded-xl border p-3 ${
            highlightEventId === ev.id
              ? 'border-coral-deep/50 bg-coral-soft/20'
              : 'border-navy/10 bg-frost/60'
          }`}
        >
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-navy px-1.5 py-0.5 font-mono text-[10px] font-bold text-frost">
                #{idx + 1} · {ev.correlatedStage ?? 'Recorded'}
              </span>
              <Link
                to={`/app/audit-logs/${ev.id}`}
                className="font-semibold text-navy hover:text-coral-deep hover:underline"
              >
                {ev.actionType}
              </Link>
              <span className="font-mono text-[10px] text-navy-muted">{ev.id}</span>
            </div>
            <p className="text-navy-muted">
              <strong className="text-navy">{ev.actorDisplayName}</strong> ·{' '}
              {ev.updatedValueSummary}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <AuditOutcomeBadge outcome={ev.outcome} />
            <span className="font-mono text-[10px] text-navy-muted">{ev.eventTimestampLabel}</span>
          </div>
        </li>
      ))}
    </ol>
  );
}
