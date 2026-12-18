import { useState } from 'react';
import { CheckCircle2, RotateCcw, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useKnowledgeReview } from '@/hooks/useKnowledgeReview';
import type { DocumentPublicationStatus, KnowledgeDocument } from '@/types/document.types';
import { DocumentPublicationBadge } from '../documents/DocumentStatusBadge';

interface KnowledgeReviewPanelProps {
  document: KnowledgeDocument;
  onClearSecurityFlag?: (docId: string) => void;
}

export function KnowledgeReviewPanel({
  document,
  onClearSecurityFlag,
}: KnowledgeReviewPanelProps): JSX.Element {
  const { actorRole, submitAction } = useKnowledgeReview();
  const [notes, setNotes] = useState('');
  const [nextReviewDate, setNextReviewDate] = useState(document.nextReviewDate);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const runTransition = (nextStatus: DocumentPublicationStatus) => {
    const res = submitAction({
      docId: document.id,
      nextStatus,
      notes,
      scheduledNextReviewDate: nextReviewDate,
    });
    if (res.ok) {
      setFeedback({ ok: true, text: `Governance status transitioned to "${nextStatus}".` });
      setNotes('');
    } else {
      setFeedback({ ok: false, text: res.error ?? 'Transition blocked.' });
    }
  };

  return (
    <section className="fv-card space-y-4 p-5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy/10 pb-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-coral-deep" aria-hidden="true" />
          <strong className="font-display text-base font-semibold text-navy">
            Knowledge Review &amp; Publication Governance
          </strong>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] text-navy-muted">Role: {actorRole}</span>
          <DocumentPublicationBadge status={document.publicationStatus} />
        </div>
      </div>

      {document.hasPromptInjectionFlag ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-coral-deep/40 bg-coral-soft/55 p-3 text-coral-ink"
        >
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <ShieldAlert className="h-4 w-4 text-coral-deep" aria-hidden="true" />
            Publication blocked until embedded prompt-injection warning is reviewed &amp; resolved.
          </span>
          {onClearSecurityFlag ? (
            <button
              type="button"
              onClick={() => onClearSecurityFlag(document.id)}
              className="rounded-lg bg-navy px-2.5 py-1 font-semibold text-frost"
            >
              Mark Security Reviewed
            </button>
          ) : null}
        </div>
      ) : null}

      {feedback ? (
        <div
          role={feedback.ok ? 'status' : 'alert'}
          className={`flex items-center gap-2 rounded-xl border px-3 py-2 font-semibold ${
            feedback.ok
              ? 'border-success/30 bg-success-soft text-success'
              : 'border-coral-deep/35 bg-coral-soft/60 text-coral-ink'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          {feedback.text}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <label className="space-y-1 font-semibold text-navy">
          <span>Reviewer Decision Notes</span>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Record policy verification note or change request reason..."
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          />
        </label>
        <label className="space-y-1 font-semibold text-navy">
          <span>Scheduled Next Policy Review Date</span>
          <input
            type="date"
            value={nextReviewDate}
            onChange={(e) => setNextReviewDate(e.target.value)}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          />
        </label>
      </div>

      <div className="flex flex-wrap gap-2">
        {document.publicationStatus === 'Draft' ||
        document.publicationStatus === 'Changes requested' ? (
          <button
            type="button"
            onClick={() => runTransition('Awaiting review')}
            className="btn-primary text-xs"
          >
            Submit for Review
          </button>
        ) : null}

        {document.publicationStatus === 'Awaiting review' ? (
          <>
            <button
              type="button"
              onClick={() => runTransition('Approved')}
              className="inline-flex items-center gap-1 rounded-xl bg-navy px-3 py-2 font-semibold text-frost hover:bg-navy-mid"
            >
              Approve Policy
            </button>
            <button
              type="button"
              onClick={() => runTransition('Changes requested')}
              className="inline-flex items-center gap-1 rounded-xl border border-coral-deep/30 bg-coral-soft/45 px-3 py-2 font-semibold text-coral-ink"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Request Changes
            </button>
          </>
        ) : null}

        {document.publicationStatus === 'Approved' ? (
          <button
            type="button"
            onClick={() => runTransition('Published')}
            className="btn-primary text-xs"
          >
            Publish Immutable Version ({document.currentVersionNumber})
          </button>
        ) : null}

        {document.publicationStatus !== 'Archived' ? (
          <button
            type="button"
            onClick={() => runTransition('Archived')}
            className="rounded-xl border border-navy/15 bg-surface px-3 py-2 font-semibold text-navy hover:bg-powder-soft"
          >
            Archive Document
          </button>
        ) : null}
      </div>

      {document.reviews.length > 0 ? (
        <div className="space-y-1.5 border-t border-navy/10 pt-3">
          <strong className="text-[11px] uppercase tracking-wider text-navy-muted">
            Governance Audit Trail
          </strong>
          <ul className="space-y-1.5">
            {document.reviews.map((rev) => (
              <li key={rev.id} className="rounded-xl border border-navy/10 bg-frost/60 p-2.5">
                <div className="flex justify-between font-semibold text-navy">
                  <span>
                    {rev.decision} · {rev.reviewerName} ({rev.reviewerRole})
                  </span>
                  <span className="font-mono text-[10px] text-navy-muted">{rev.timestamp}</span>
                </div>
                <p className="mt-0.5 text-[11px] text-navy-muted">{rev.notes}</p>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
