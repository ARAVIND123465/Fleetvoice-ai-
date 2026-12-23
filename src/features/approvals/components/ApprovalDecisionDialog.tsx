import { useState } from 'react';
import type { ApprovalDecisionType } from '../types/approval.types';

export interface ApprovalDecisionDialogProps {
  decision: ApprovalDecisionType;
  actionType: string;
  submitting: boolean;
  onConfirm: (note: string) => void;
  onCancel: () => void;
}

export function ApprovalDecisionDialog({
  decision,
  actionType,
  submitting,
  onConfirm,
  onCancel,
}: ApprovalDecisionDialogProps): JSX.Element {
  const [note, setNote] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const requiresNote = decision === 'REJECT' || decision === 'REQUEST_REVISION';
  const heading =
    decision === 'APPROVE'
      ? `Confirm Simulated Approval`
      : decision === 'REJECT'
        ? 'Reject Proposed Action'
        : 'Request Plan Revision';

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleaned = note.trim();
    if (requiresNote && cleaned.length < 3) {
      setValidationError(
        decision === 'REJECT'
          ? 'Please enter a rejection reason (minimum 3 characters).'
          : 'Please enter revision feedback (minimum 3 characters).',
      );
      return;
    }
    setValidationError(null);
    onConfirm(cleaned);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="fv-card space-y-3 border-navy/25 bg-surface p-4"
      aria-label={heading}
    >
      <h4 className="font-display text-base font-semibold text-navy">{heading}</h4>
      <p className="text-xs text-navy-muted">
        Action: <strong className="text-navy">{actionType}</strong> · Simulation mode only (no real
        dispatch or external notification will occur).
      </p>
      <label className="block text-xs font-medium text-navy">
        {decision === 'APPROVE'
          ? 'Optional reviewer comment'
          : decision === 'REJECT'
            ? 'Rejection reason (required)'
            : 'Revision feedback (required)'}
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={3}
          className="mt-1 w-full rounded-xl border border-navy/15 bg-frost/60 p-2 text-xs text-navy focus-visible:outline focus-visible:outline-2 focus-visible:outline-coral"
          placeholder={
            decision === 'APPROVE'
              ? 'Add optional verification note...'
              : 'Explain the operational reason...'
          }
        />
      </label>
      {validationError && (
        <p role="alert" className="text-xs font-semibold text-coral-ink">
          {validationError}
        </p>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={submitting}
          className="rounded-xl border border-navy/15 bg-surface px-3 py-1.5 text-xs font-semibold text-navy hover:bg-frost disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="btn-primary px-3 py-1.5 text-xs disabled:opacity-50"
        >
          {submitting
            ? 'Processing...'
            : decision === 'APPROVE'
              ? 'Confirm Approve (Sim)'
              : decision === 'REJECT'
                ? 'Confirm Reject'
                : 'Submit Revision Request'}
        </button>
      </div>
    </form>
  );
}
