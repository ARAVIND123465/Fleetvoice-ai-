import type { AdministrativeActivityEvent } from '@/types/organization.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function AdministrativeActivityFeed({
  events,
}: {
  events: ReadonlyArray<AdministrativeActivityEvent>;
}): JSX.Element {
  return (
    <section className="fv-card space-y-3 p-5 text-xs">
      <div className="flex items-center justify-between border-b border-navy/10 pb-2.5">
        <div>
          <strong className="font-display text-base font-semibold text-navy">
            Administrative Activity Events (Redacted &amp; Audit-Ready)
          </strong>
          <p className="text-[11px] text-navy-muted">
            Structured governance timeline prepared for Task 21 Audit Logs. Sensitive tokens and
            full email prefixes are masked.
          </p>
        </div>
        <StatusBadge tone="powder">{events.length} Events</StatusBadge>
      </div>

      {events.length === 0 ? (
        <p className="text-navy-muted">No administrative events recorded yet in this workspace.</p>
      ) : (
        <ul className="space-y-2">
          {events.slice(0, 8).map((ev) => (
            <li key={ev.id} className="rounded-xl border border-navy/10 bg-frost/65 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong className="text-navy">
                  {ev.actionType} · {ev.targetEntity}
                </strong>
                <StatusBadge tone={ev.outcome === 'Blocked by Guardrail' ? 'coral' : 'success'}>
                  {ev.outcome}
                </StatusBadge>
              </div>
              <p className="mt-1 text-[11px] text-navy-muted">
                Actor: <strong className="text-navy">{ev.actorName}</strong> · Prev:{' '}
                {ev.previousValueSummary} → Next: {ev.updatedValueSummary}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
