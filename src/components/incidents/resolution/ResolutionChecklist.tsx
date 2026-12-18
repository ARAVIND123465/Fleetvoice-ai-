import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Lock, RotateCcw, ShieldAlert } from 'lucide-react';
import { useForm } from 'react-hook-form';
import {
  resolutionClosureSchema,
  type ResolutionClosureFormValues,
} from '@/schemas/incident.schema';
import type { IncidentLifecycleStatus, ResolutionSummary } from '@/types/incident.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface ResolutionChecklistProps {
  status: IncidentLifecycleStatus;
  summary: ResolutionSummary;
  pendingApprovalCount: number;
  onToggleChecklistItem: (itemId: string) => void;
  onCloseIncident: (values: ResolutionClosureFormValues) => { ok: boolean; reason?: string };
  onReopenIncident: (reason: string) => { ok: boolean; reason?: string };
}

export function ResolutionChecklist({
  status,
  summary,
  pendingApprovalCount,
  onToggleChecklistItem,
  onCloseIncident,
  onReopenIncident,
}: ResolutionChecklistProps): JSX.Element {
  const [closureError, setClosureError] = useState<string | null>(null);
  const [reopenReason, setReopenReason] = useState('');
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResolutionClosureFormValues>({
    resolver: zodResolver(resolutionClosureSchema),
    defaultValues: {
      finalDescription: summary.finalDescription,
      relatedShipmentOutcome: summary.relatedShipmentOutcome,
      relatedVehicleOutcome: summary.relatedVehicleOutcome,
      finalOperationalImpact: summary.finalOperationalImpact,
      followUpRequirements: summary.followUpRequirements,
    },
  });

  const inputClass =
    'mt-1 w-full rounded-xl border border-navy/15 bg-frost/60 px-3 py-2 text-xs text-navy outline-none focus-visible:border-coral';

  const isClosed = status === 'Closed' || status === 'Resolved';

  return (
    <div className="space-y-5 text-xs">
      <div className="fv-card space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold text-navy">
              Incident Resolution Verification &amp; Closure
            </h2>
            <p className="text-navy-muted">
              Unresolved dependencies and required verification items must be checked before
              closing.
            </p>
          </div>
          <StatusBadge tone={isClosed ? 'success' : pendingApprovalCount > 0 ? 'coral' : 'powder'}>
            {status} · {pendingApprovalCount} Pending Approval(s)
          </StatusBadge>
        </div>

        {closureError ? (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-coral-deep/35 bg-coral-soft/60 px-3.5 py-2.5 font-semibold text-coral-ink"
          >
            <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{closureError}</span>
          </div>
        ) : null}

        {actionSuccess ? (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-success/25 bg-success-soft px-3.5 py-2.5 font-semibold text-success"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{actionSuccess}</span>
          </div>
        ) : null}

        {summary.verificationChecklist.length > 0 ? (
          <div className="space-y-2 rounded-2xl border border-navy/10 bg-frost/60 p-4">
            <strong className="text-navy">Resolution Verification Checklist</strong>
            {summary.verificationChecklist.map((chk) => (
              <label key={chk.id} className="flex items-center gap-2.5 font-medium text-navy">
                <input
                  type="checkbox"
                  checked={chk.checked}
                  disabled={status === 'Closed'}
                  onChange={() => onToggleChecklistItem(chk.id)}
                  className="h-4 w-4 rounded"
                />
                <span>
                  {chk.label} {chk.required ? '(Required)' : ''}
                </span>
              </label>
            ))}
          </div>
        ) : null}

        {status !== 'Closed' ? (
          <form
            onSubmit={handleSubmit((vals) => {
              setClosureError(null);
              setActionSuccess(null);
              const res = onCloseIncident(vals);
              if (!res.ok) {
                setClosureError(res.reason ?? 'Closure requirements not met.');
              } else {
                setActionSuccess('Incident marked Closed with verified summary.');
              }
            })}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2"
            noValidate
          >
            <label className="font-semibold text-navy sm:col-span-2">
              Final Resolution Description *
              <textarea
                rows={3}
                {...register('finalDescription')}
                placeholder="Summarize verified recovery & final customer/fleet confirmation..."
                className={inputClass}
              />
              {errors.finalDescription ? (
                <span className="text-[11px] text-coral-deep">
                  {errors.finalDescription.message}
                </span>
              ) : null}
            </label>

            <label className="font-semibold text-navy">
              Related Shipment Outcome *
              <input {...register('relatedShipmentOutcome')} className={inputClass} />
            </label>

            <label className="font-semibold text-navy">
              Related Vehicle Outcome *
              <input {...register('relatedVehicleOutcome')} className={inputClass} />
            </label>

            <label className="font-semibold text-navy sm:col-span-2">
              Final Operational Impact *
              <input {...register('finalOperationalImpact')} className={inputClass} />
            </label>

            <label className="font-semibold text-navy sm:col-span-2">
              Follow-Up Requirements
              <input {...register('followUpRequirements')} className={inputClass} />
            </label>

            <div className="flex justify-end sm:col-span-2">
              <button type="submit" className="btn-primary gap-1.5 text-xs">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                Verify &amp; Close Incident
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-3 rounded-2xl border border-navy/10 bg-frost/60 p-4">
            <div className="font-semibold text-navy">
              Closed At: {summary.resolvedAtTimestamp ?? 'Recorded'} · Final Summary:{' '}
              {summary.finalDescription}
            </div>
            <div className="flex flex-wrap items-center gap-2 border-t border-navy/10 pt-3">
              <input
                type="text"
                value={reopenReason}
                onChange={(e) => setReopenReason(e.target.value)}
                aria-label="Reason to reopen closed incident"
                placeholder="Required explanation to reopen closed incident..."
                className="min-h-[36px] flex-1 rounded-xl border border-navy/15 bg-surface px-3 text-navy"
              />
              <button
                type="button"
                onClick={() => {
                  setClosureError(null);
                  setActionSuccess(null);
                  const res = onReopenIncident(reopenReason);
                  if (!res.ok) {
                    setClosureError(res.reason ?? 'Reopening requires an explanation.');
                  } else {
                    setReopenReason('');
                    setActionSuccess('Incident transitioned to Reopened.');
                  }
                }}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-coral-deep/35 bg-coral-soft px-3.5 font-semibold text-coral-ink"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reopen Incident
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
