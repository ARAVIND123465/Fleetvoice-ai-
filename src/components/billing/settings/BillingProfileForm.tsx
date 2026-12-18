import { zodResolver } from '@hookform/resolvers/zod';
import { Save } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { billingProfileSchema, type BillingProfileValues } from '@/schemas/billing.schema';
import type { BillingProfile } from '@/types/billing.types';

export function BillingProfileForm({
  profile,
  canEdit,
  onSaveProfile,
}: {
  profile: BillingProfile;
  canEdit: boolean;
  onSaveProfile: (values: BillingProfileValues) => void;
}): JSX.Element {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<BillingProfileValues>({
    resolver: zodResolver(billingProfileSchema),
    defaultValues: {
      organizationBillingName: profile.organizationBillingName,
      demoBillingAddress: profile.demoBillingAddress,
      country: profile.country,
      state: profile.state,
      city: profile.city,
      postalCode: profile.postalCode,
      billingContactName: profile.billingContactName,
      billingContactEmailPlaceholder: profile.billingContactEmailPlaceholder,
      currency: profile.currency,
      billingFrequency: profile.billingFrequency,
      taxRegistrationPlaceholder: profile.taxRegistrationPlaceholder,
      purchaseOrderPlaceholder: profile.purchaseOrderPlaceholder,
      invoiceNotificationEnabled: profile.invoiceNotificationEnabled,
    },
  });

  return (
    <form onSubmit={handleSubmit(onSaveProfile)} className="fv-card space-y-4 p-6 text-xs">
      <div className="rounded-xl border border-navy/10 bg-powder-soft/35 p-3 text-navy">
        <strong>Placeholder Configuration Notice:</strong> Store only fictional demonstration
        organization details. Real GST verification, foreign exchange conversions, and statutory tax
        invoicing are handled exclusively by Phase 9 backend services.
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="space-y-1 font-semibold text-navy">
          <span>Organization Billing Name</span>
          <input
            type="text"
            disabled={!canEdit}
            {...register('organizationBillingName')}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy disabled:opacity-60"
          />
          {errors.organizationBillingName ? (
            <span className="block text-[11px] text-coral-deep">
              {errors.organizationBillingName.message}
            </span>
          ) : null}
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Billing Contact Name</span>
          <input
            type="text"
            disabled={!canEdit}
            {...register('billingContactName')}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy disabled:opacity-60"
          />
        </label>

        <label className="space-y-1 font-semibold text-navy sm:col-span-2">
          <span>Demonstration Billing Address</span>
          <input
            type="text"
            disabled={!canEdit}
            {...register('demoBillingAddress')}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy disabled:opacity-60"
          />
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Country</span>
          <input
            type="text"
            disabled={!canEdit}
            {...register('country')}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy disabled:opacity-60"
          />
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>State</span>
          <input
            type="text"
            disabled={!canEdit}
            {...register('state')}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy disabled:opacity-60"
          />
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>City</span>
          <input
            type="text"
            disabled={!canEdit}
            {...register('city')}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy disabled:opacity-60"
          />
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Postal Code</span>
          <input
            type="text"
            disabled={!canEdit}
            {...register('postalCode')}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy disabled:opacity-60"
          />
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Billing Contact Email (Placeholder)</span>
          <input
            type="email"
            disabled={!canEdit}
            {...register('billingContactEmailPlaceholder')}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy disabled:opacity-60"
          />
          {errors.billingContactEmailPlaceholder ? (
            <span className="block text-[11px] text-coral-deep">
              {errors.billingContactEmailPlaceholder.message}
            </span>
          ) : null}
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Currency Label Preference</span>
          <select
            disabled={!canEdit}
            {...register('currency')}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy disabled:opacity-60"
          >
            <option value="INR">INR (₹)</option>
            <option value="USD">USD ($)</option>
            <option value="EUR">EUR (€)</option>
            <option value="GBP">GBP (£)</option>
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Tax Registration Placeholder (Not Verified)</span>
          <input
            type="text"
            disabled={!canEdit}
            {...register('taxRegistrationPlaceholder')}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 font-mono text-navy disabled:opacity-60"
          />
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Purchase Order Reference Placeholder</span>
          <input
            type="text"
            disabled={!canEdit}
            {...register('purchaseOrderPlaceholder')}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 font-mono text-navy disabled:opacity-60"
          />
        </label>
      </div>

      <label className="flex items-center gap-2 font-semibold text-navy">
        <input
          type="checkbox"
          disabled={!canEdit}
          {...register('invoiceNotificationEnabled')}
          className="accent-coral"
        />
        Display in-app invoice availability reminders
      </label>

      {canEdit ? (
        <div className="flex justify-end">
          <button type="submit" className="btn-primary inline-flex items-center gap-1.5 text-xs">
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            Save Billing Preferences
          </button>
        </div>
      ) : null}
    </form>
  );
}
