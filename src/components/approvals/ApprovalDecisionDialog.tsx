import { useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import type { ApprovalRequest } from '@/types/approval.types';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';

interface ApprovalDecisionDialogProps {
  request: ApprovalRequest | null;
  pendingAction: 'Approved' | 'Rejected' | 'Revision requested' | null;
  onClose: () => void;
  onSubmitDecision: (reasonOrNote: string) => { ok: boolean; error?: string };
}

export function ApprovalDecisionDialog({
  request,
  pendingAction,
  onClose,
  onSubmitDecision,
}: ApprovalDecisionDialogProps): JSX.Element {
  const [reasonOrNote, setReasonOrNote] = useState('');
  const [errorText, setErrorText] = useState<string | null>(null);

  const handleConfirm = () => {
    setErrorText(null);
    const defaultNote =
      pendingAction === 'Approved' && reasonOrNote.trim().length === 0
        ? `Confirmed simulated approval for ${request?.id ?? 'request'}.`
        : reasonOrNote;
    const res = onSubmitDecision(defaultNote);
    if (!res.ok) {
      setErrorText(res.error ?? 'Action not permitted.');
      return;
    }
    setReasonOrNote('');
    onClose();
  };

  return (
    <Dialog
      open={Boolean(request && pendingAction)}
      onOpenChange={(open) => {
        if (!open) {
          setErrorText(null);
          setReasonOrNote('');
          onClose();
        }
      }}
    >
      <DialogContent className="max-w-[500px]">
        {request && pendingAction ? (
          <div className="space-y-4 text-xs">
            <DialogTitle>
              Confirm {pendingAction}: {request.id}
            </DialogTitle>
            <DialogDescription>
              {request.title} — Approval decisions are recorded separately from simulated execution
              and do not dispatch real external vehicles or services.
            </DialogDescription>

            {errorText ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-coral-deep/35 bg-coral-soft/60 p-3 font-semibold text-coral-ink"
              >
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{errorText}</span>
              </div>
            ) : null}

            <label className="block font-semibold text-navy">
              {pendingAction === 'Approved'
                ? 'Approval Confirmation Note (Optional)'
                : `Required Reason for ${pendingAction} *`}
              <textarea
                rows={3}
                value={reasonOrNote}
                onChange={(e) => setReasonOrNote(e.target.value)}
                aria-label="Decision justification or reason"
                placeholder={
                  pendingAction === 'Approved'
                    ? 'Optional operator instructions...'
                    : 'Explain why this request is rejected or needs revision (min 5 chars)...'
                }
                className="mt-1 w-full rounded-xl border border-navy/15 bg-frost/60 p-2.5 text-navy outline-none focus-visible:border-coral"
              />
            </label>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-navy/15 bg-surface px-4 py-2 font-semibold text-navy"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                className={
                  pendingAction === 'Rejected'
                    ? 'rounded-xl bg-coral-deep px-4 py-2 font-semibold text-frost'
                    : 'btn-primary text-xs'
                }
              >
                Confirm {pendingAction}
              </button>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
