import { useState, type FormEvent } from 'react';
import { CheckCircle2, ClipboardCheck } from 'lucide-react';
import { QUALITY_CRITERIA_TEMPLATE } from '@/data/callScenarios.mock';
import { useAuthStore } from '@/stores/auth.store';
import { useConversationsStore } from '@/stores/conversations.store';
import type {
  QualityCriterionScore,
  QualityReview,
  QualityReviewStatus,
} from '@/types/qualityReview.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface QualityReviewFormProps {
  conversationId: string;
  workspaceId: string;
}

export function QualityReviewForm({
  conversationId,
  workspaceId,
}: QualityReviewFormProps): JSX.Element {
  const user = useAuthStore((s) => s.user);
  const reviews = useConversationsStore((s) => s.qualityReviews);
  const submitQualityReview = useConversationsStore((s) => s.submitQualityReview);

  const [criteria, setCriteria] = useState<QualityCriterionScore[]>(() =>
    QUALITY_CRITERIA_TEMPLATE.map((c) => ({ ...c })),
  );
  const [manualRating, setManualRating] = useState<1 | 2 | 3 | 4 | 5>(5);
  const [status, setStatus] = useState<QualityReviewStatus>('Approved');
  const [reviewerNotes, setReviewerNotes] = useState('');
  const [recommendations, setRecommendations] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  const conversationReviews = reviews.filter(
    (r) => r.workspaceId === workspaceId && r.conversationId === conversationId,
  );

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const review: QualityReview = {
      id: `qr-${Date.now()}`,
      conversationId,
      workspaceId,
      reviewerName: user.fullName,
      reviewedAt: 'Just now (Human QA Entry)',
      manualRating,
      status,
      criteria: criteria.map((c) => ({ ...c })),
      reviewerNotes: reviewerNotes.trim() || 'Manual review completed cleanly.',
      recommendations: recommendations.trim() || 'No script revisions required.',
    };
    submitQualityReview(review);
    setReviewerNotes('');
    setRecommendations('');
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-navy/15 bg-powder-soft/50 p-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="h-4 w-4 text-navy" aria-hidden="true" />
            <strong className="text-navy">Human Quality Review Assessment</strong>
          </div>
          <StatusBadge tone="coral">Human-Entered Rating · Not Auto AI Evaluated</StatusBadge>
        </div>
        <p className="mt-1 text-navy-muted">
          Ratings and checklist items recorded below represent manual human QA review entries,
          distinct from simulated conversation summaries.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {criteria.map((item) => (
            <label
              key={item.key}
              className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-navy/10 bg-frost/75 px-3 py-2.5 text-xs text-navy"
            >
              <span className="font-medium">{item.label}</span>
              <input
                type="checkbox"
                checked={item.passed}
                onChange={(e) =>
                  setCriteria((prev) =>
                    prev.map((c) => (c.key === item.key ? { ...c, passed: e.target.checked } : c)),
                  )
                }
                className="h-4 w-4 accent-coral"
              />
            </label>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="qr-manual-rating"
              className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
            >
              Manual Quality Rating (1–5)
            </label>
            <select
              id="qr-manual-rating"
              value={manualRating}
              onChange={(e) => setManualRating(Number(e.target.value) as 1 | 2 | 3 | 4 | 5)}
              className="mt-1.5 min-h-[38px] w-full rounded-xl border border-navy/15 bg-frost px-3 text-xs font-semibold text-navy"
            >
              <option value={5}>5 / 5 — Exemplary Compliance</option>
              <option value={4}>4 / 5 — Strong Operational Delivery</option>
              <option value={3}>3 / 5 — Acceptable · Minor Coaching</option>
              <option value={2}>2 / 5 — Needs Script Coaching</option>
              <option value={1}>1 / 5 — Policy or Safety Miss</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="qr-status"
              className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
            >
              Review Status
            </label>
            <select
              id="qr-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as QualityReviewStatus)}
              className="mt-1.5 min-h-[38px] w-full rounded-xl border border-navy/15 bg-frost px-3 text-xs font-semibold text-navy"
            >
              <option value="Approved">Approved</option>
              <option value="Needs Coaching">Needs Coaching</option>
              <option value="Pending Review">Pending Review</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="qr-notes"
              className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
            >
              Reviewer Notes
            </label>
            <textarea
              id="qr-notes"
              rows={2}
              value={reviewerNotes}
              onChange={(e) => setReviewerNotes(e.target.value)}
              placeholder="Document accuracy, verification timing, and customer clarity…"
              className="mt-1.5 w-full rounded-xl border border-navy/15 bg-frost p-2.5 text-xs text-navy"
            />
          </div>

          <div>
            <label
              htmlFor="qr-recs"
              className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
            >
              Improvement Recommendations
            </label>
            <textarea
              id="qr-recs"
              rows={2}
              value={recommendations}
              onChange={(e) => setRecommendations(e.target.value)}
              placeholder="Suggested prompt, glossary, or escalation adjustments…"
              className="mt-1.5 w-full rounded-xl border border-navy/15 bg-frost p-2.5 text-xs text-navy"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className="btn-primary text-xs">
            Submit Human Quality Review
          </button>
          {savedNotice ? (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-success">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Review saved to workspace QA log
            </span>
          ) : null}
        </div>
      </form>

      <div className="space-y-2 border-t border-navy/10 pt-4">
        <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-navy-muted">
          Quality Review History ({conversationReviews.length})
        </h3>
        {conversationReviews.length === 0 ? (
          <p className="text-xs text-navy-muted">
            No human QA reviews submitted yet for {conversationId}.
          </p>
        ) : (
          conversationReviews.map((rev) => (
            <div key={rev.id} className="rounded-xl border border-navy/10 bg-surface p-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong className="text-navy">
                  Rating: {rev.manualRating}/5 · Reviewer: {rev.reviewerName}
                </strong>
                <StatusBadge tone={rev.status === 'Approved' ? 'success' : 'coral'}>
                  {rev.status}
                </StatusBadge>
              </div>
              <p className="mt-1 text-navy-muted">{rev.reviewerNotes}</p>
              <p className="mt-0.5 text-[11px] font-semibold text-navy">
                Recommendation: {rev.recommendations}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
