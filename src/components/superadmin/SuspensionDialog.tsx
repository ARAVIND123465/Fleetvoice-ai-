import { useState, type FormEvent } from 'react';
import { Ban } from 'lucide-react';

export function SuspensionDialog({
  organizationName,
  onConfirm,
  onCancel,
}: {
  organizationName: string;
  onConfirm: (reason: string) => { ok: boolean; error?: string };
  onCancel: () => void;
}): JSX.Element {
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = onConfirm(reason);
    if (!res.ok) {
      setError(res.error ?? 'Reason is required.');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Suspend ${organizationName}`}
      className="fixed inset-0 z-50 grid place-items-center bg-navy/60 p-4"
    >
      <form onSubmit={handleSubmit} className="fv-card w-full max-w-md space-y-4 p-6 text-xs">
        <div className="flex items-center gap-2 text-coral-ink">
          <Ban className="h-5 w-5" aria-hidden="true" />
          <h3 className="font-display text-lg font-semibold text-navy">
            Suspend Organization (Simulated)
          </h3>
        </div>
        <p className="text-navy-muted">
          Suspending <strong className="text-navy">{organizationName}</strong> pauses simulated
          workspace activity and records a permanent entry in Platform Audit Logs.
        </p>

        <label className="block space-y-1 font-semibold text-navy">
          <span>Mandatory Audit Reason *</span>
          <textarea
            rows={3}
            aria-label="Suspension audit reason"
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              setError(null);
            }}
            placeholder="e.g., Simulated billing past-due escalation verified by operations"
            className="w-full rounded-xl border border-navy/15 bg-frost/75 p-2.5 text-navy"
          />
        </label>

        {error ? (
          <div role="alert" className="font-semibold text-coral-ink">
            {error}
          </div>
        ) : null}

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-navy/15 bg-surface px-4 py-2 font-semibold text-navy hover:bg-powder-soft"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-xl bg-coral-deep px-4 py-2 font-semibold text-frost hover:opacity-90"
          >
            Confirm Suspension
          </button>
        </div>
      </form>
    </div>
  );
}
