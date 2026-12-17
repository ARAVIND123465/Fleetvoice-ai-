import { AlertTriangle } from 'lucide-react';
import type { AssignmentValidationIssue } from '@/types/assignment.types';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';

interface AssignmentConflictDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  issues: ReadonlyArray<AssignmentValidationIssue>;
  vehicleReg: string;
  driverName: string;
  onConfirmReplace: () => void;
}

export function AssignmentConflictDialog({
  open,
  onOpenChange,
  issues,
  vehicleReg,
  driverName,
  onConfirmReplace,
}: AssignmentConflictDialogProps): JSX.Element {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <div className="flex items-center gap-2 text-coral-ink">
          <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          <DialogTitle>Confirm Assignment Replacement</DialogTitle>
        </div>
        <DialogDescription className="mt-2 text-sm text-navy-muted">
          Pairing <strong>{driverName}</strong> with <strong>{vehicleReg}</strong> replaces an
          existing active assignment in the simulated workspace:
        </DialogDescription>
        <ul className="mt-3 space-y-2 rounded-2xl border border-coral-deep/25 bg-coral-soft/45 p-3 text-xs text-coral-ink">
          {issues.map((issue, idx) => (
            <li key={`${issue.code}-${idx}`}>• {issue.message}</li>
          ))}
        </ul>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="rounded-xl border border-navy/15 bg-frost px-4 py-2 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirmReplace}
            className="rounded-xl bg-coral px-4 py-2 text-xs font-bold text-navy hover:bg-coral-soft"
          >
            Confirm &amp; Replace Assignment
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
