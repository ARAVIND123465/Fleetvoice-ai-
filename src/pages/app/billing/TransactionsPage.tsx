import { useMemo, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePlanEntitlements } from '@/hooks/usePlanEntitlements';
import { useBillingStore } from '@/stores/billing.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { BillingPermissionGuard } from '@/components/billing/entitlements/BillingPermissionGuard';
import { TransactionHistoryTable } from '@/components/billing/transactions/TransactionHistoryTable';

export default function TransactionsPage(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const { canBillingAction } = usePlanEntitlements();

  const transactions = useBillingStore((s) => s.transactions);
  const invoices = useBillingStore((s) => s.invoices);
  const paymentMethods = useBillingStore((s) => s.paymentMethods);
  const runSimulatedPayment = useBillingStore((s) => s.runSimulatedPayment);

  const [banner, setBanner] = useState<string | null>(null);

  const wsTxns = useMemo(
    () => transactions.filter((t) => t.workspaceId === activeWorkspace.id),
    [transactions, activeWorkspace.id],
  );
  const wsInvoices = useMemo(
    () => invoices.filter((i) => i.workspaceId === activeWorkspace.id),
    [invoices, activeWorkspace.id],
  );
  const defaultMethodLabel =
    paymentMethods.find((m) => m.workspaceId === activeWorkspace.id && m.isDefault)
      ?.issuerOrLabel ?? 'Simulated PO Preference';

  const canManagePayments = canBillingAction('manage:payment-preferences');

  return (
    <PageContainer className="max-w-[1440px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Ledger Simulation`}
        title="Payment Transactions & Failure Scenarios"
        description="Inspect demonstration payment attempts and simulate success, failure, expiry, retry, pending, cancel, and refund events synchronized cleanly with invoices."
        badgeLabel="Simulation Only · No Live Settlement"
        badgeTone="powder"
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

      <BillingPermissionGuard permission="view:invoices">
        <TransactionHistoryTable
          transactions={wsTxns}
          invoices={wsInvoices}
          canManagePayments={canManagePayments}
          onRunScenario={(invoiceId, scenario) => {
            const res = runSimulatedPayment({
              invoiceId,
              scenario,
              paymentMethodLabel: defaultMethodLabel,
            });
            if (res) {
              setBanner(
                `Simulated "${scenario}" on ${res.invoiceNumber} -> Transaction ${res.id} (${res.status}).`,
              );
            }
          }}
        />
      </BillingPermissionGuard>
    </PageContainer>
  );
}
