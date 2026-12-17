import { zodResolver } from '@hookform/resolvers/zod';
import { Clock } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { DELAY_REASONS } from '@/data/shipments.mock';
import { etaUpdateSchema, type ETAUpdateFormValues } from '@/schemas/delivery.schema';
import type { ETAEstimate } from '@/types/shipment.types';

interface ETAUpdateFormProps {
  eta: ETAEstimate;
  onUpdateEta: (values: ETAUpdateFormValues) => void;
}

export function ETAUpdateForm({ eta, onUpdateEta }: ETAUpdateFormProps): JSX.Element {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ETAUpdateFormValues>({
    resolver: zodResolver(etaUpdateSchema),
    defaultValues: {
      currentEstimatedEta: eta.currentEstimatedEta,
      delayDurationMinutes: eta.delayDurationMinutes,
      delayReason: eta.delayReason ?? 'Traffic delay',
      proposedRecoveryAction:
        eta.proposedRecoveryAction ?? 'Notify receiving dock of revised arrival.',
    },
  });

  const inputClass =
    'mt-1 h-10 w-full rounded-xl border border-navy/15 bg-frost/70 px-3 text-sm text-navy';

  return (
    <form onSubmit={handleSubmit(onUpdateEta)} noValidate className="fv-card space-y-4 p-5 text-xs">
      <div className="flex items-center gap-2">
        <Clock className="h-4 w-4 text-coral-deep" aria-hidden="true" />
        <h2 className="font-display text-lg font-semibold text-navy">
          ETA &amp; Delay Intelligence (Deterministic Estimate)
        </h2>
      </div>
      <p className="text-navy-muted">
        Original Planned ETA: <strong className="text-navy">{eta.originalPlannedEta}</strong> · Last
        Update: {eta.lastEtaUpdate}. Values are illustrative operator simulations.
      </p>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <label className="font-semibold text-navy">
          Revised Estimated ETA *
          <input {...register('currentEstimatedEta')} className={inputClass} />
          {errors.currentEstimatedEta ? (
            <span className="mt-1 block text-[11px] text-coral-deep">
              {errors.currentEstimatedEta.message}
            </span>
          ) : null}
        </label>

        <label className="font-semibold text-navy">
          Delay Duration (minutes) *
          <input type="number" {...register('delayDurationMinutes')} className={inputClass} />
        </label>

        <label className="font-semibold text-navy">
          Delay Reason *
          <select {...register('delayReason')} className={inputClass}>
            {DELAY_REASONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </label>

        <label className="font-semibold text-navy sm:col-span-3">
          Proposed Operational Recovery Action *
          <input {...register('proposedRecoveryAction')} className={inputClass} />
        </label>
      </div>

      <div className="flex justify-end">
        <button type="submit" className="btn-primary text-xs">
          Update Simulated ETA
        </button>
      </div>
    </form>
  );
}
