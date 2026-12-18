import { useMemo } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useBillingStore } from '@/stores/billing.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { BillingPermissionGuard } from '@/components/billing/entitlements/BillingPermissionGuard';
import { InvoiceDetailView } from '@/components/billing/invoices/InvoiceDetailView';

export default function InvoiceDetailPage(): JSX.Element {
  const { invoiceId } = useParams<{ invoiceId: string }>();
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const invoices = useBillingStore((s) => s.invoices);

  const invoice = useMemo(
    () => invoices.find((i) => i.id === invoiceId && i.workspaceId === activeWorkspace.id) ?? null,
    [invoices, invoiceId, activeWorkspace.id],
  );

  if (!invoice) {
    return (
      <PageContainer>
        <EmptyState
          title="Demonstration invoice not found"
          description="Select an invoice inside the active organization workspace."
          action={
            <Link to="/app/billing/invoices" className="btn-primary text-xs">
              Back to Invoices
            </Link>
          }
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer className="max-w-[1200px] space-y-6">
      <div className="print:hidden">
        <Link
          to="/app/billing/invoices"
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          All Demonstration Invoices
        </Link>
      </div>

      <BillingPermissionGuard permission="view:invoices">
        <InvoiceDetailView invoice={invoice} />
      </BillingPermissionGuard>
    </PageContainer>
  );
}
