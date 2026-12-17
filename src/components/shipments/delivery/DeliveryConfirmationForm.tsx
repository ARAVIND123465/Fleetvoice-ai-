import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import {
  deliveryConfirmationSchema,
  type DeliveryConfirmationFormValues,
} from '@/schemas/delivery.schema';
import { validateDeliveryConfirmation } from '@/services/mockDelivery.service';
import type { Shipment } from '@/types/shipment.types';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';

interface DeliveryConfirmationFormProps {
  shipment: Shipment;
  onConfirmDelivery: (values: DeliveryConfirmationFormValues) => {
    ok: boolean;
    error?: string;
  };
}

export function DeliveryConfirmationForm({
  shipment,
  onConfirmDelivery,
}: DeliveryConfirmationFormProps): JSX.Element {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingValues, setPendingValues] = useState<DeliveryConfirmationFormValues | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(
    null,
  );

  const {
    register,
    watch,
    handleSubmit,
    formState: { errors },
  } = useForm<DeliveryConfirmationFormValues>({
    resolver: zodResolver(deliveryConfirmationSchema),
    defaultValues: {
      deliveredAt: '2026-12-16 17:45 IST',
      recipientNamePlaceholder: 'Receiving Dock Coordinator (Placeholder)',
      deliveredPackageCount: shipment.cargo.packageCount,
      missingPackageCount: 0,
      damagedPackageCount: 0,
      condition: 'Intact',
      confirmationMethod: 'Manual operator confirmation',
      notes: 'All cartons unloaded cleanly against simulated manifest.',
      discrepancyReviewedByOperator: false,
      documentLabel: `pod-${shipment.id.toLowerCase()}-demo.pdf`,
    },
  });

  const watched = watch();
  const validation = validateDeliveryConfirmation(shipment.cargo.packageCount, {
    deliveredPackageCount: Number(watched.deliveredPackageCount ?? 0),
    missingPackageCount: Number(watched.missingPackageCount ?? 0),
    damagedPackageCount: Number(watched.damagedPackageCount ?? 0),
    condition: watched.condition,
    discrepancyReviewedByOperator: Boolean(watched.discrepancyReviewedByOperator),
  });

  const handleFormValid = (values: DeliveryConfirmationFormValues): void => {
    setFeedback(null);
    const check = validateDeliveryConfirmation(shipment.cargo.packageCount, values);
    if (check.hasDiscrepancy && !values.discrepancyReviewedByOperator) {
      setFeedback({
        kind: 'error',
        text: check.warningMessage ?? 'Confirm discrepancy review before completing delivery.',
      });
      return;
    }
    setPendingValues(values);
    setConfirmOpen(true);
  };

  const handleFinalConfirm = (): void => {
    if (!pendingValues) return;
    const res = onConfirmDelivery(pendingValues);
    setConfirmOpen(false);
    setPendingValues(null);
    setFeedback(
      res.ok
        ? { kind: 'success', text: 'Simulated Proof of Delivery recorded cleanly.' }
        : { kind: 'error', text: res.error ?? 'Failed to record delivery confirmation.' },
    );
  };

  const inputClass =
    'mt-1 h-10 w-full rounded-xl border border-navy/15 bg-frost/70 px-3 text-sm text-navy';

  return (
    <>
      <form
        onSubmit={handleSubmit(handleFormValid)}
        noValidate
        className="fv-card space-y-5 p-5 text-xs"
      >
        <div>
          <h2 className="font-display text-lg font-semibold text-navy">
            Simulated Delivery Confirmation &amp; POD
          </h2>
          <p className="mt-1 text-navy-muted">
            Expected Manifest Count: <strong>{shipment.cargo.packageCount} packages</strong>. No
            real signatures, photos, or government IDs are collected.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="font-semibold text-navy">
            Delivery Timestamp *
            <input {...register('deliveredAt')} className={inputClass} />
          </label>

          <label className="font-semibold text-navy">
            Recipient Placeholder *
            <input {...register('recipientNamePlaceholder')} className={inputClass} />
            {errors.recipientNamePlaceholder ? (
              <span className="mt-1 block text-[11px] text-coral-deep">
                {errors.recipientNamePlaceholder.message}
              </span>
            ) : null}
          </label>

          <label className="font-semibold text-navy">
            Confirmation Method *
            <select {...register('confirmationMethod')} className={inputClass}>
              <option value="Manual operator confirmation">Manual operator confirmation</option>
              <option value="Simulated driver voice confirmation">
                Simulated driver voice confirmation
              </option>
              <option value="Demonstration document reference">
                Demonstration document reference
              </option>
            </select>
          </label>

          <label className="font-semibold text-navy">
            Delivered Packages *
            <input type="number" {...register('deliveredPackageCount')} className={inputClass} />
          </label>

          <label className="font-semibold text-navy">
            Missing Packages *
            <input type="number" {...register('missingPackageCount')} className={inputClass} />
          </label>

          <label className="font-semibold text-navy">
            Damaged Packages *
            <input type="number" {...register('damagedPackageCount')} className={inputClass} />
          </label>

          <label className="font-semibold text-navy">
            Delivery Condition *
            <select {...register('condition')} className={inputClass}>
              <option value="Intact">Intact</option>
              <option value="Partial shortage">Partial shortage</option>
              <option value="Minor damage">Minor damage</option>
              <option value="Rejected">Rejected</option>
            </select>
          </label>

          <label className="font-semibold text-navy sm:col-span-2">
            Simulated POD File Reference *
            <input {...register('documentLabel')} className={inputClass} />
          </label>

          <label className="font-semibold text-navy sm:col-span-3">
            Delivery Notes &amp; Exception Summary *
            <textarea
              {...register('notes')}
              rows={2}
              className="mt-1 w-full rounded-xl border border-navy/15 bg-frost/70 p-3 text-sm text-navy"
            />
          </label>
        </div>

        <label className="flex items-start gap-2.5 rounded-2xl border border-navy/15 bg-frost/75 p-3 font-semibold text-navy">
          <input
            type="checkbox"
            {...register('discrepancyReviewedByOperator')}
            className="mt-0.5 h-4 w-4 rounded border-navy/30"
          />
          <span>
            Operator discrepancy review confirmed (required if missing/damaged items or short-count
            occur)
          </span>
        </label>

        {validation.warningMessage ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-coral-deep/30 bg-coral-soft/65 p-3 font-semibold text-coral-ink"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{validation.warningMessage}</span>
          </div>
        ) : null}

        {feedback ? (
          <div
            role="status"
            className={`flex items-center gap-2 rounded-xl border p-3 font-semibold ${
              feedback.kind === 'success'
                ? 'border-success/25 bg-success-soft text-success'
                : 'border-coral-deep/30 bg-coral-soft text-coral-ink'
            }`}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{feedback.text}</span>
          </div>
        ) : null}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={Boolean(validation.warningMessage)}
            className="btn-primary text-xs disabled:opacity-50"
          >
            Record Delivery Confirmation
          </button>
        </div>
      </form>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogTitle>Confirm Delivery Completion</DialogTitle>
          <DialogDescription className="mt-2 text-sm text-navy-muted">
            Finalize simulated delivery record for <strong>{shipment.id}</strong> (
            {pendingValues?.deliveredPackageCount} delivered, {pendingValues?.missingPackageCount}{' '}
            missing, {pendingValues?.damagedPackageCount} damaged · {pendingValues?.condition}).
          </DialogDescription>
          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmOpen(false)}
              className="rounded-xl border border-navy/15 bg-frost px-4 py-2 text-xs font-semibold text-navy"
            >
              Cancel
            </button>
            <button type="button" onClick={handleFinalConfirm} className="btn-primary text-xs">
              Confirm Simulated POD
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
