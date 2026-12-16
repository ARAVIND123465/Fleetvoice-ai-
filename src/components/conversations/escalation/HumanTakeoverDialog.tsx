import { useState } from 'react';
import { UserCheck } from 'lucide-react';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { buttonVariants } from '@/components/ui/buttonVariants';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

interface HumanTakeoverDialogProps {
  open: boolean;
  callId: string;
  callerName: string;
  actionTitle: string;
  actionDescription: string;
  requiresReason?: boolean;
  onCancel: () => void;
  onConfirm: (reason: string) => void;
}

export function HumanTakeoverDialog({
  open,
  callId,
  callerName,
  actionTitle,
  actionDescription,
  requiresReason = true,
  onCancel,
  onConfirm,
}: HumanTakeoverDialogProps): JSX.Element {
  const [reason, setReason] = useState('Operator requested direct dispatch confirmation');

  return (
    <Dialog open={open} onOpenChange={(o) => (!o ? onCancel() : undefined)}>
      <DialogContent className="max-w-[460px]">
        <div className="mb-2">
          <StatusBadge tone="coral">Simulated Escalation Control</StatusBadge>
        </div>
        <DialogTitle>{actionTitle}</DialogTitle>
        <DialogDescription>
          Call {callId} ({callerName}). {actionDescription} This is a frontend simulation and does
          not perform real call transfers or dispatch emergency teams.
        </DialogDescription>

        {requiresReason ? (
          <div className="mt-4">
            <label
              htmlFor="takeover-reason"
              className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
            >
              Reason / Escalation Note
            </label>
            <textarea
              id="takeover-reason"
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-navy/15 bg-frost p-2.5 text-xs text-navy"
            />
          </div>
        ) : null}

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirm(reason)}
            className="btn-primary gap-1.5 text-xs"
          >
            <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Confirm Action (Simulated)
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
