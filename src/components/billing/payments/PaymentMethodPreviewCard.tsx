import { zodResolver } from '@hookform/resolvers/zod';
import { CreditCard, Plus, Trash2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import {
  paymentMethodPreviewSchema,
  type PaymentMethodPreviewValues,
} from '@/schemas/billing.schema';
import type { PaymentMethodPreview } from '@/types/invoice.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function PaymentMethodPreviewCard({
  methods,
  canEdit,
  onAddMethod,
  onSetDefault,
  onRemoveMethod,
}: {
  methods: ReadonlyArray<PaymentMethodPreview>;
  canEdit: boolean;
  onAddMethod: (vals: PaymentMethodPreviewValues) => void;
  onSetDefault: (id: string) => void;
  onRemoveMethod: (id: string) => void;
}): JSX.Element {
  const {
    register,
    reset,
    handleSubmit,
    formState: { errors },
  } = useForm<PaymentMethodPreviewValues>({
    resolver: zodResolver(paymentMethodPreviewSchema),
    defaultValues: {
      kind: 'Enterprise invoicing',
      issuerOrLabel: '',
      maskedIdentifier: 'Demo PO •••• 0099',
      expiryPreview: '12/2029',
      billingContact: 'accounts-demo@fleetvoice-demo.example',
    },
  });

  const submitForm = (vals: PaymentMethodPreviewValues) => {
    onAddMethod(vals);
    reset();
  };

  return (
    <div className="space-y-6 text-xs">
      <div className="rounded-2xl border border-coral-deep/30 bg-coral-soft/20 p-4 text-navy">
        <strong>Security &amp; PCI Scope Notice:</strong> This is a future-ready preview UI only. Do
        NOT enter real credit/debit card numbers, CVV codes, bank account numbers, or UPI IDs.
        Payment gateway SDKs (Stripe/Razorpay) belong strictly to Phase 9 backend integration.
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {methods.map((m) => (
          <article key={m.id} className="fv-card flex flex-col justify-between gap-3 p-5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2.5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-powder-soft text-navy">
                  <CreditCard className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <strong className="block font-display text-base font-semibold text-navy">
                    {m.issuerOrLabel}
                  </strong>
                  <span className="font-mono text-[11px] text-navy-muted">
                    {m.kind} · {m.maskedIdentifier}
                  </span>
                </div>
              </div>
              {m.isDefault ? <StatusBadge tone="success">Default</StatusBadge> : null}
            </div>

            <div className="text-[11px] text-navy-muted">
              Expiry Preview: <strong className="text-navy">{m.expiryPreview}</strong> · Contact:{' '}
              {m.billingContact} · Status: {m.status}
            </div>

            {canEdit ? (
              <div className="flex items-center justify-end gap-2 border-t border-navy/10 pt-2.5">
                {!m.isDefault ? (
                  <button
                    type="button"
                    onClick={() => onSetDefault(m.id)}
                    className="rounded-lg border border-navy/15 bg-frost px-2.5 py-1 font-semibold text-navy hover:bg-powder-soft"
                  >
                    Set Default
                  </button>
                ) : null}
                <button
                  type="button"
                  aria-label={`Remove ${m.issuerOrLabel}`}
                  onClick={() => onRemoveMethod(m.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-coral-deep/30 bg-coral-soft/45 px-2.5 py-1 font-semibold text-coral-ink"
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                  Remove
                </button>
              </div>
            ) : null}
          </article>
        ))}
      </div>

      {canEdit ? (
        <form onSubmit={handleSubmit(submitForm)} className="fv-card space-y-4 p-5">
          <strong className="block font-display text-base font-semibold text-navy">
            Add Demonstration Payment Method Preview
          </strong>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="space-y-1 font-semibold text-navy">
              <span>Method Type</span>
              <select
                {...register('kind')}
                className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
              >
                <option value="Enterprise invoicing">Enterprise invoicing</option>
                <option value="Credit card">Credit card</option>
                <option value="Debit card">Debit card</option>
                <option value="UPI">UPI</option>
                <option value="Bank transfer">Bank transfer</option>
              </select>
            </label>

            <label className="space-y-1 font-semibold text-navy">
              <span>Display Label (Fictional)</span>
              <input
                type="text"
                placeholder="e.g., Fleet Corp Settlement Ref"
                {...register('issuerOrLabel')}
                className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
              />
              {errors.issuerOrLabel ? (
                <span className="block text-[11px] text-coral-deep">
                  {errors.issuerOrLabel.message}
                </span>
              ) : null}
            </label>

            <label className="space-y-1 font-semibold text-navy">
              <span>Masked Identifier ONLY (No Real Numbers)</span>
              <input
                type="text"
                aria-label="Masked payment identifier"
                {...register('maskedIdentifier')}
                className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 font-mono text-navy"
              />
              {errors.maskedIdentifier ? (
                <span className="block text-[11px] text-coral-deep">
                  {errors.maskedIdentifier.message}
                </span>
              ) : null}
            </label>

            <label className="space-y-1 font-semibold text-navy">
              <span>Expiry / Reference Term</span>
              <input
                type="text"
                {...register('expiryPreview')}
                className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
              />
            </label>

            <label className="space-y-1 font-semibold text-navy sm:col-span-2">
              <span>Billing Contact Label</span>
              <input
                type="text"
                {...register('billingContact')}
                className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
              />
            </label>
          </div>

          <div className="flex justify-end">
            <button type="submit" className="btn-primary inline-flex items-center gap-1.5 text-xs">
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Save Demonstration Method
            </button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
