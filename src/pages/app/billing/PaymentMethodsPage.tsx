import { useMemo, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePlanEntitlements } from '@/hooks/usePlanEntitlements';
import { useBillingStore } from '@/stores/billing.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { BillingPermissionGuard } from '@/components/billing/entitlements/BillingPermissionGuard';
import { PaymentMethodPreviewCard } from '@/components/billing/payments/PaymentMethodPreviewCard';

export default function PaymentMethodsPage(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const { canBillingAction } = usePlanEntitlements();

  const methods = useBillingStore((s) => s.paymentMethods);
  const addPaymentMethodPreview = useBillingStore((s) => s.addPaymentMethodPreview);
  const setDefaultPaymentMethod = useBillingStore((s) => s.setDefaultPaymentMethod);
  const removePaymentMethodPreview = useBillingStore((s) => s.removePaymentMethodPreview);

  const [banner, setBanner] = useState<string | null>(null);

  const wsMethods = useMemo(
    () => methods.filter((m) => m.workspaceId === activeWorkspace.id),
    [methods, activeWorkspace.id],
  );

  const canManage = canBillingAction('manage:payment-preferences');

  return (
    <PageContainer className="max-w-[1360px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Planned Gateway Preferences`}
        title="Payment Method Configuration Preview"
        description="Configure masked payment method labels (Enterprise Invoicing, Card Preview, UPI, Bank Transfer). Never collects real card numbers or bank details."
        badgeLabel="Simulation Only · Zero Payment SDKs"
        badgeTone="coral"
        actions={
          <Link
            to="/app/billing"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Billing Overview
          </Link>
        }
      />

      {banner ? (
        <div
          role="status"
          className="rounded-2xl border border-powder-deep/35 bg-powder-soft/45 px-4 py-3 text-xs font-semibold text-navy"
        >
          {banner}
        </div>
      ) : null}

      <BillingPermissionGuard
        permission="view:invoices"
        fallbackText="Payment method previews require Finance Viewer or Billing Administrator access."
      >
        <PaymentMethodPreviewCard
          methods={wsMethods}
          canEdit={canManage}
          onAddMethod={(vals) => {
            const added = addPaymentMethodPreview(activeWorkspace.id, vals);
            setBanner(`Added masked preview payment method "${added.issuerOrLabel}".`);
          }}
          onSetDefault={(id) => {
            setDefaultPaymentMethod(activeWorkspace.id, id);
            setBanner(`Set ${id} as default preview settlement preference.`);
          }}
          onRemoveMethod={(id) => {
            removePaymentMethodPreview(id);
            setBanner(`Removed demonstration method ${id}.`);
          }}
        />
      </BillingPermissionGuard>
    </PageContainer>
  );
}
