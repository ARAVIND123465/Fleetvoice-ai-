import type { ApprovalRequestItem } from '@/types/dashboard.types';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { buttonVariants } from '@/components/ui/buttonVariants';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

interface ApprovalConfirmationDialogProps {
  request: ApprovalRequestItem | null;
  pendingDecision: 'Approved' | 'Rejected' | null;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ApprovalConfirmationDialog({
  request,
  pendingDecision,
  onConfirm,
  onCancel,
}: ApprovalConfirmationDialogProps): JSX.Element {
  const isApprove = pendingDecision === 'Approved';

  return (
    <Dialog
      open={Boolean(request && pendingDecision)}
      onOpenChange={(o) => (!o ? onCancel() : undefined)}
    >
      <DialogContent className="max-w-[480px]">
        {request && pendingDecision ? (
          <>
            <div className="mb-2">
              <StatusBadge tone="coral">Frontend Simulation</StatusBadge>
            </div>
            <DialogTitle>
              Confirm simulated {isApprove ? 'approval' : 'rejection'} for {request.id}
            </DialogTitle>
            <DialogDescription>
              This action updates local mock state only and does not dispatch vehicles, towing, or
              customer messages.
            </DialogDescription>

            <div className="mt-4 rounded-2xl border border-navy/10 bg-frost/70 p-3.5 text-xs">
              <strong className="block text-sm font-bold text-navy">{request.requestTitle}</strong>
              <p className="mt-1 text-navy-muted">{request.description}</p>
              <p className="mt-2 font-semibold text-navy">Impact: {request.operationalImpact}</p>
            </div>

            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={onCancel}
                className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={onConfirm}
                className={cn(
                  isApprove
                    ? 'btn-primary text-xs'
                    : 'inline-flex min-h-[36px] items-center justify-center rounded-xl bg-coral px-4 text-xs font-bold text-navy hover:bg-coral-deep hover:text-frost',
                )}
              >
                Confirm {isApprove ? 'Approval' : 'Rejection'} (Simulated)
              </button>
            </div>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
