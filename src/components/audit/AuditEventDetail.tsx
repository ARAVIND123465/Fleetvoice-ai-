import { useState, type FormEvent } from 'react';
import { ArrowUpRight, Lock, MessageSquarePlus } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { AuditEvent, AuditReviewNote } from '@/types/audit.types';
import { AuditChangeComparison } from './AuditChangeComparison';
import { AuditCorrelationViewer } from './AuditCorrelationViewer';
import { AuditOutcomeBadge } from './AuditOutcomeBadge';
import { AuditSeverityBadge } from './AuditSeverityBadge';

export function AuditEventDetail({
  event,
  allWorkspaceEvents,
  reviewNotes,
  canReview,
  onAddReviewNote,
}: {
  event: AuditEvent;
  allWorkspaceEvents: ReadonlyArray<AuditEvent>;
  reviewNotes: ReadonlyArray<AuditReviewNote>;
  canReview: boolean;
  onAddReviewNote: (noteText: string) => void;
}): JSX.Element {
  const [noteText, setNoteText] = useState('');

  const submitNote = (e: FormEvent) => {
    e.preventDefault();
    if (noteText.trim().length < 3) return;
    onAddReviewNote(noteText);
    setNoteText('');
  };

  return (
    <div className="space-y-6 text-xs">
      <div className="rounded-2xl border border-powder-deep/35 bg-powder-soft/30 p-4 text-navy">
        <strong className="inline-flex items-center gap-1.5">
          <Lock className="h-3.5 w-3.5 text-coral-deep" aria-hidden="true" />
          Append-Only Simulation Integrity Notice
        </strong>
        <p className="mt-0.5 text-navy-muted">
          Historical event fields are frozen and cannot be edited or deleted in this UI. Review
          notes are appended separately. Browser mock logs are not cryptographically tamper-proof;
          immutable hashing and WORM storage will be enforced by Phase 9 backend services.
        </p>
      </div>

      <section className="fv-card space-y-4 p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-navy/10 pb-4">
          <div>
            <span className="font-mono text-[11px] font-bold text-coral-deep">
              {event.id} · {event.eventCategory}
            </span>
            <h2 className="mt-0.5 font-display text-2xl font-semibold text-navy">
              {event.actionType}
            </h2>
            <p className="text-navy-muted">
              Source: {event.eventSource} · {event.eventTimestampIso}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <AuditOutcomeBadge outcome={event.outcome} />
            <AuditSeverityBadge severity={event.severity} />
            {event.targetRoute ? (
              <Link
                to={event.targetRoute}
                className="inline-flex items-center gap-1 rounded-xl border border-navy/15 bg-frost px-3 py-1.5 font-semibold text-navy hover:bg-powder-soft"
              >
                Open Related Resource
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            ) : null}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <span className="text-[10px] uppercase text-navy-muted">Actor</span>
            <strong className="mt-0.5 block text-navy">
              {event.actorDisplayName} ({event.actorType})
            </strong>
            <span className="text-[11px] text-navy-muted">{event.actorRole}</span>
          </div>
          <div>
            <span className="text-[10px] uppercase text-navy-muted">Affected Resource</span>
            <strong className="mt-0.5 block text-navy">
              {event.targetEntityType} · {event.targetEntityId}
            </strong>
            <span className="text-[11px] text-navy-muted">
              Region: {event.region ?? 'Workspace'}
            </span>
          </div>
          <div>
            <span className="text-[10px] uppercase text-navy-muted">Correlation &amp; Links</span>
            <strong className="mt-0.5 block font-mono text-navy">{event.correlationId}</strong>
            <span className="text-[11px] text-navy-muted">
              Approval: {event.relatedApprovalId ?? '—'} · Call:{' '}
              {event.relatedConversationId ?? '—'}
            </span>
          </div>
          <div>
            <span className="text-[10px] uppercase text-navy-muted">Sanitized Metadata</span>
            <div className="mt-0.5 space-y-0.5 font-mono text-[10px] text-navy">
              {Object.entries(event.sanitizedMetadata).map(([k, v]) => (
                <div key={k}>
                  {k}: {v}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <AuditChangeComparison event={event} />

      <AuditCorrelationViewer
        allWorkspaceEvents={allWorkspaceEvents}
        correlationId={event.correlationId}
        highlightEventId={event.id}
      />

      <section className="fv-card space-y-4 p-5">
        <strong className="inline-flex items-center gap-1.5 font-display text-base font-semibold text-navy">
          <MessageSquarePlus className="h-4 w-4 text-coral-deep" aria-hidden="true" />
          Separate Audit Review Notes ({reviewNotes.length})
        </strong>

        {canReview ? (
          <form onSubmit={submitNote} className="flex flex-wrap gap-2">
            <input
              type="text"
              aria-label="Append separate audit review note"
              placeholder="Attach separate reviewer finding without mutating original event..."
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              className="min-w-[260px] flex-1 rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
            />
            <button type="submit" className="btn-primary text-xs">
              Append Review Note
            </button>
          </form>
        ) : null}

        {reviewNotes.length === 0 ? (
          <p className="text-navy-muted">No review notes attached to this event.</p>
        ) : (
          <ul className="space-y-2">
            {reviewNotes.map((n) => (
              <li key={n.id} className="rounded-xl border border-navy/10 bg-frost/60 p-3">
                <strong className="text-navy">
                  {n.authorName} ({n.authorRole})
                </strong>{' '}
                · <span className="text-navy-muted">{n.createdTimestampLabel}</span>
                <p className="mt-1 text-navy">{n.note}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
