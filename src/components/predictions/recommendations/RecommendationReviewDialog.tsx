import { useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import type { OperationalRecommendation } from '@/types/prediction.types';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';

interface RecommendationReviewDialogProps {
  recommendation: OperationalRecommendation | null;
  mode: 'accept' | 'dismiss' | 'review' | null;
  onClose: () => void;
  onConfirmAccept: (recId: string, note: string) => void;
  onConfirmDismissOrReview: (recId: string, mode: 'dismiss' | 'review', note: string) => void;
}

export function RecommendationReviewDialog({
  recommendation,
  mode,
  onClose,
  onConfirmAccept,
  onConfirmDismissOrReview,
}: RecommendationReviewDialogProps): JSX.Element {
  const [note, setNote] = useState(
    'Reviewed supporting demonstration evidence; queuing proposed action with mandatory human approval.',
  );

  return (
    <Dialog open={Boolean(recommendation && mode)} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        {recommendation && mode ? (
          <div className="space-y-4 text-xs">
            <DialogTitle>
              {mode === 'accept'
                ? 'Queue Proposed Action for Human Approval'
                : mode === 'review'
                  ? 'Mark Recommendation Under Review'
                  : 'Dismiss Recommendation'}
            </DialogTitle>
            <DialogDescription>
              {recommendation.title} — Accepting prepares an Approval Center request and NEVER
              executes changes automatically.
            </DialogDescription>

            <label className="block space-y-1 font-semibold text-navy">
              <span>Operator Review Note</span>
              <textarea
                rows={3}
                aria-label="Operator review note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full rounded-xl border border-navy/15 bg-frost/70 p-2.5 text-navy"
              />
            </label>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-navy/15 px-3 py-1.5 font-semibold text-navy"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const trimmed = note.trim() || 'Reviewed by dispatcher.';
                  if (mode === 'accept') {
                    onConfirmAccept(recommendation.id, trimmed);
                  } else {
                    onConfirmDismissOrReview(recommendation.id, mode, trimmed);
                  }
                  onClose();
                }}
                className="btn-primary inline-flex items-center gap-1.5 text-xs"
              >
                {mode === 'dismiss' ? (
                  <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {mode === 'accept'
                  ? 'Send to Approval Queue'
                  : mode === 'review'
                    ? 'Confirm Under Review'
                    : 'Confirm Dismiss'}
              </button>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
