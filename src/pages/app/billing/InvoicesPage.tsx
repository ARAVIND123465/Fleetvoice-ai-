import { useMemo } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePlanEntitlements } from '@/hooks/usePlanEntitlements';
import { useBillingStore } from '@/stores/billing.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { BillingPermissionGuard } from '@/components/billing/entitlements/BillingPermissionGuard';
import { InvoiceTable } from '@/components/billing/invoices/InvoiceTable';

export default function InvoicesPage(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const invoices = useBillingStore((s) => s.invoices);
  const { effectiveBillingRole } = usePlanEntitlements();

  const wsInvoices = useMemo(
    () => invoices.filter((i) => i.workspaceId === activeWorkspace.id),
    [invoices, activeWorkspace.id],
  );

  return (
    <PageContainer className="max-w-[1440px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Role: ${effectiveBillingRole}`}
        title="Demonstration Invoice Directory"
        description="Review historical demonstration invoices, subtotal line items, discounts, illustrative tax previews, and formula-safe CSV exports (NOT tax invoices)."
        badgeLabel="DEMONSTRATION RECORDS ONLY"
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

      <BillingPermissionGuard permission="view:invoices">
        <InvoiceTable invoices={wsInvoices} />
      </BillingPermissionGuard>
    </PageContainer>
  );
}
