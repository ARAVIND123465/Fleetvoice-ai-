import { useState } from 'react';
import { Play } from 'lucide-react';
import { formatMinorCurrency } from '@/services/billingCalculation.service';
import type { Invoice, PaymentScenarioKind, PaymentTransaction } from '@/types/invoice.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

const SCENARIOS: ReadonlyArray<PaymentScenarioKind> = [
  'Successful payment',
  'Failed payment',
  'Payment pending',
  'Payment retry',
  'Expired payment method',
  'Cancelled checkout',
  'Refund preview',
];

export function TransactionHistoryTable({
  transactions,
  invoices,
  canManagePayments,
  onRunScenario,
}: {
  transactions: ReadonlyArray<PaymentTransaction>;
  invoices: ReadonlyArray<Invoice>;
  canManagePayments: boolean;
  onRunScenario: (invoiceId: string, scenario: PaymentScenarioKind) => void;
}): JSX.Element {
  const [selectedInvoiceId, setSelectedInvoiceId] = useState(invoices[0]?.id ?? '');
  const [selectedScenario, setSelectedScenario] =
    useState<PaymentScenarioKind>('Successful payment');
  const [expandedTxnId, setExpandedTxnId] = useState<string | null>(transactions[0]?.id ?? null);

  return (
    <div className="space-y-6 text-xs">
      {canManagePayments && invoices.length > 0 ? (
        <section className="dark-surface rounded-card border border-navy bg-navy p-5 text-frost">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-frost/15 pb-3">
            <div>
              <strong className="font-display text-base font-semibold text-frost">
                Payment Scenario Simulation Console
              </strong>
              <p className="text-[11px] text-powder">
                Test simulated success, failure, expiry, pending clearing, retry, cancel, and refund
                timelines cleanly with synchronized invoice statuses.
              </p>
            </div>
            <StatusBadge tone="coral">Simulation Only · No Payment Gateway</StatusBadge>
          </div>

          <div className="mt-4 flex flex-wrap items-end gap-3">
            <label className="space-y-1">
              <span className="text-powder">Target Demonstration Invoice</span>
              <select
                aria-label="Target demonstration invoice"
                value={selectedInvoiceId}
                onChange={(e) => setSelectedInvoiceId(e.target.value)}
                className="block rounded-xl border border-frost/20 bg-navy-mid px-3 py-2 text-frost"
              >
                {invoices.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.invoiceNumber} ({i.status})
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-powder">Payment Outcome Scenario</span>
              <select
                aria-label="Select payment scenario"
                value={selectedScenario}
                onChange={(e) => setSelectedScenario(e.target.value as PaymentScenarioKind)}
                className="block rounded-xl border border-frost/20 bg-navy-mid px-3 py-2 text-frost"
              >
                {SCENARIOS.map((sc) => (
                  <option key={sc} value={sc}>
                    {sc}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={() => onRunScenario(selectedInvoiceId, selectedScenario)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-coral px-4 py-2 font-bold text-navy hover:opacity-95"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              Simulate Payment Scenario
            </button>
          </div>
        </section>
      ) : null}

      <div className="fv-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-navy/10 bg-frost/75 text-[11px] uppercase tracking-wider text-navy-muted">
                <th className="px-4 py-3 font-semibold">Transaction ID</th>
                <th className="px-4 py-3 font-semibold">Invoice</th>
                <th className="px-4 py-3 font-semibold">Method &amp; Reference</th>
                <th className="px-4 py-3 font-semibold">Amount</th>
                <th className="px-4 py-3 font-semibold">Scenario</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 text-right font-semibold">Timeline</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10">
              {transactions.map((t) => (
                <tr key={t.id} className="align-top hover:bg-frost/50">
                  <td className="px-4 py-3 font-mono font-bold text-navy">
                    {t.id}
                    <span className="block font-sans text-[10px] font-normal text-navy-muted">
                      {t.transactionDateLabel}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-navy">{t.invoiceNumber}</td>
                  <td className="px-4 py-3 text-navy">
                    <span className="block">{t.paymentMethodLabel}</span>
                    <span className="font-mono text-[10px] text-navy-muted">
                      {t.referenceIdentifier}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono font-semibold text-navy">
                    {formatMinorCurrency(t.amountMinorUnits, t.currency)}
                  </td>
                  <td className="px-4 py-3 text-navy">{t.scenarioKind}</td>
                  <td className="px-4 py-3">
                    <StatusBadge
                      tone={
                        t.status === 'Successful'
                          ? 'success'
                          : t.status === 'Failed'
                            ? 'coral'
                            : 'powder'
                      }
                    >
                      {t.status}
                    </StatusBadge>
                    {t.failureReason ? (
                      <p className="mt-1 max-w-[210px] text-[10px] text-coral-deep">
                        {t.failureReason}
                      </p>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => setExpandedTxnId(expandedTxnId === t.id ? null : t.id)}
                      className="rounded-lg border border-navy/15 px-2.5 py-1 font-semibold text-navy hover:bg-powder-soft"
                    >
                      {expandedTxnId === t.id ? 'Hide' : 'Inspect'}
                    </button>
                    {expandedTxnId === t.id ? (
                      <ul className="mt-2 space-y-1 text-left text-[10px] text-navy-muted">
                        {t.timelineSteps.map((step) => (
                          <li key={step}>• {step}</li>
                        ))}
                      </ul>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
