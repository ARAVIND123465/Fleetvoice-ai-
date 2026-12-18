import { useState } from 'react';
import { ArrowRightLeft } from 'lucide-react';
import type { OrganizationMember } from '@/types/team.types';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';

export function OwnershipTransferModal({
  open,
  onOpenChange,
  members,
  onTransfer,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  members: ReadonlyArray<OrganizationMember>;
  onTransfer: (fromMemberId: string, toMemberId: string) => { ok: boolean; error?: string };
}): JSX.Element {
  const currentOwner =
    members.find((m) => m.primaryRoleId === 'ROLE-OWNER' && m.status === 'Active') ?? members[0];
  const candidates = members.filter((m) => currentOwner && m.id !== currentOwner.id);

  const [step, setStep] = useState(0);
  const [targetId, setTargetId] = useState(candidates[0]?.id ?? '');
  const [error, setError] = useState<string | null>(null);

  const selectedTarget = candidates.find((c) => c.id === targetId) ?? candidates[0];

  const handleConfirm = () => {
    setError(null);
    if (!currentOwner || !selectedTarget) return;
    const res = onTransfer(currentOwner.id, selectedTarget.id);
    if (!res.ok) {
      setError(res.error ?? 'Ownership transfer blocked.');
      return;
    }
    setStep(0);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg text-xs">
        <DialogTitle className="inline-flex items-center gap-2">
          <ArrowRightLeft className="h-4 w-4 text-coral-deep" aria-hidden="true" />
          Simulated Organization Ownership Transfer
        </DialogTitle>
        <DialogDescription>
          Transfers workspace ownership cleanly in simulation mode while guaranteeing an active
          Organization Owner remains. Blocked for suspended or inactive members.
        </DialogDescription>

        {error ? (
          <div
            role="alert"
            className="mt-3 rounded-xl border border-coral-deep/35 bg-coral-soft/25 p-3 font-semibold text-coral-ink"
          >
            {error}
          </div>
        ) : null}

        {step === 0 ? (
          <div className="mt-4 space-y-2">
            <span className="block font-semibold text-navy">
              Step 1 — Select Candidate Organization Member
            </span>
            <select
              aria-label="Target member for ownership transfer"
              value={targetId}
              onChange={(e) => setTargetId(e.target.value)}
              className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
            >
              {candidates.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.fullName} ({m.status})
                </option>
              ))}
            </select>
          </div>
        ) : null}

        {step === 1 && selectedTarget && currentOwner ? (
          <div className="mt-4 space-y-2 rounded-xl border border-navy/10 bg-frost/70 p-3">
            <strong className="block text-navy">Step 2 — Review Ownership Impact</strong>
            <p className="text-navy-muted">
              Current Owner: <strong className="text-navy">{currentOwner.fullName}</strong> →
              Proposed Owner: <strong className="text-navy">{selectedTarget.fullName}</strong> (
              {selectedTarget.status})
            </p>
            <p className="text-navy-muted">
              Previous owner transitions to Organization Administrator; billing, security, and RBAC
              elevation previews move to the nominated owner.
            </p>
          </div>
        ) : null}

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="rounded-xl border border-navy/15 px-3 py-1.5 font-semibold text-navy"
          >
            Cancel
          </button>
          {step === 0 ? (
            <button type="button" onClick={() => setStep(1)} className="btn-primary text-xs">
              Review Impact
            </button>
          ) : (
            <button type="button" onClick={handleConfirm} className="btn-primary text-xs">
              Confirm Simulated Ownership Transfer
            </button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
