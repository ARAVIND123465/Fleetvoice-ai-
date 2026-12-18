import { useMemo, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { AuditEvent, AuditReviewNote, AuditSeverity } from '@/types/audit.types';
import { AuditOutcomeBadge } from './AuditOutcomeBadge';
import { AuditSeverityBadge } from './AuditSeverityBadge';

export function SecurityEventPanel({
  events,
  reviewNotes,
  canReview,
  onAddNote,
}: {
  events: ReadonlyArray<AuditEvent>;
  reviewNotes: ReadonlyArray<AuditReviewNote>;
  canReview: boolean;
  onAddNote: (eventId: string, note: string) => void;
}): JSX.Element {
  const [severityFilter, setSeverityFilter] = useState<'All' | AuditSeverity>('All');
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});

  const securityEvents = useMemo(
    () =>
      events.filter(
        (e) =>
          (e.eventCategory === 'Security' ||
            e.eventCategory === 'Authentication' ||
            e.eventCategory === 'Data Access' ||
            e.outcome === 'Denied' ||
            e.requiresReview) &&
          (severityFilter === 'All' || e.severity === severityFilter),
      ),
    [events, severityFilter],
  );

  return (
    <div className="space-y-4 text-xs">
      <div className="rounded-2xl border border-coral-deep/30 bg-coral-soft/20 p-4 text-navy">
        <strong>Privacy &amp; Scope Guard:</strong> Security event previews display simulated login
        validation outcomes, RBAC denials, and redacted exports cleanly. No IP addresses, browser
        fingerprints, or intrusive surveillance records are collected.
      </div>

      <div className="fv-card flex flex-wrap items-center justify-between gap-2 p-4">
        <strong className="inline-flex items-center gap-1.5 text-navy">
          <ShieldAlert className="h-4 w-4 text-coral-deep" aria-hidden="true" />
          Security &amp; Sensitive Event Queue ({securityEvents.length})
        </strong>
        <select
          aria-label="Filter security events by severity"
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value as 'All' | AuditSeverity)}
          className="rounded-xl border border-navy/15 bg-frost/75 px-3 py-1.5 font-semibold text-navy"
        >
          <option value="All">All Severities</option>
          {(['Critical', 'High', 'Medium', 'Low', 'Info'] as const).map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-3">
        {securityEvents.map((ev) => {
          const notes = reviewNotes.filter((n) => n.eventId === ev.id);
          return (
            <article key={ev.id} className="fv-card space-y-2.5 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <Link
                    to={`/app/audit-logs/${ev.id}`}
                    className="font-semibold text-navy hover:text-coral-deep hover:underline"
                  >
                    {ev.id} · {ev.actionType}
                  </Link>
                  <p className="text-[11px] text-navy-muted">
                    Actor: {ev.actorDisplayName} ({ev.actorRole}) · {ev.updatedValueSummary}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <AuditOutcomeBadge outcome={ev.outcome} />
                  <AuditSeverityBadge severity={ev.severity} />
                </div>
              </div>

              {notes.length > 0 ? (
                <div className="rounded-xl border border-navy/10 bg-frost/60 p-2 text-[11px]">
                  {notes.map((n) => (
                    <div key={n.id}>
                      <strong>{n.authorName}:</strong> {n.note}
                    </div>
                  ))}
                </div>
              ) : null}

              {canReview ? (
                <div className="flex flex-wrap gap-2 pt-1">
                  <input
                    type="text"
                    placeholder="Record review note (stored separately)..."
                    value={draftNotes[ev.id] ?? ''}
                    onChange={(e) =>
                      setDraftNotes((prev) => ({ ...prev, [ev.id]: e.target.value }))
                    }
                    className="min-w-[240px] flex-1 rounded-xl border border-navy/15 bg-frost/75 px-3 py-1.5 text-navy"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const txt = draftNotes[ev.id] ?? '';
                      if (txt.trim().length < 3) return;
                      onAddNote(ev.id, txt);
                      setDraftNotes((prev) => ({ ...prev, [ev.id]: '' }));
                    }}
                    className="rounded-xl border border-navy/15 bg-surface px-3 py-1.5 font-semibold text-navy hover:bg-powder-soft"
                  >
                    Add Review Note
                  </button>
                </div>
              ) : null}
            </article>
          );
        })}
      </div>
    </div>
  );
}
