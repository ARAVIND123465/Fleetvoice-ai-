import { useState } from 'react';
import { AlertCircle, Rocket } from 'lucide-react';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { buttonVariants } from '@/components/ui/buttonVariants';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

interface PublishConfirmationDialogProps {
  open: boolean;
  agentName: string;
  validationErrors: ReadonlyArray<string>;
  onCancel: () => void;
  onConfirmPublish: (changeSummary: string) => void;
}

export function PublishConfirmationDialog({
  open,
  agentName,
  validationErrors,
  onCancel,
  onConfirmPublish,
}: PublishConfirmationDialogProps): JSX.Element {
  const [changeSummary, setChangeSummary] = useState('Updated instructions and safety settings');

  return (
    <Dialog open={open} onOpenChange={(isOpen) => (!isOpen ? onCancel() : undefined)}>
      <DialogContent className="max-w-[500px]">
        <div className="mb-2">
          <StatusBadge tone="coral">Simulated Publishing</StatusBadge>
        </div>
        <DialogTitle>Publish simulated snapshot for {agentName}</DialogTitle>
        <DialogDescription>
          Publishing creates an immutable mock version snapshot in local state. It does not activate
          a real voice agent or live phone line.
        </DialogDescription>

        {validationErrors.length > 0 ? (
          <div
            role="alert"
            className="mt-4 rounded-2xl border border-coral-deep/30 bg-coral-soft/60 p-3.5 text-xs text-coral-ink"
          >
            <div className="flex items-center gap-1.5 font-bold">
              <AlertCircle className="h-4 w-4" aria-hidden="true" />
              <span>Resolve configuration errors before publishing:</span>
            </div>
            <ul className="mt-1.5 list-disc space-y-0.5 pl-5">
              {validationErrors.map((err) => (
                <li key={err}>{err}</li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="mt-4">
            <label
              htmlFor="publish-change-summary"
              className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
            >
              Version Change Summary
            </label>
            <input
              id="publish-change-summary"
              type="text"
              value={changeSummary}
              onChange={(e) => setChangeSummary(e.target.value)}
              className="mt-1.5 min-h-[40px] w-full rounded-xl border border-navy/15 bg-frost px-3 text-xs text-navy"
              placeholder="Summarize what changed in this version…"
            />
          </div>
        )}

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
            disabled={validationErrors.length > 0}
            onClick={() => onConfirmPublish(changeSummary)}
            className="btn-primary gap-1.5 text-xs disabled:opacity-45"
          >
            <Rocket className="h-3.5 w-3.5" aria-hidden="true" />
            Confirm Simulated Publish
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
