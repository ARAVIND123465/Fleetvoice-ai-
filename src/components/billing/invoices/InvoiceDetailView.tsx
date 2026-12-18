import { Printer } from 'lucide-react';
import { formatMinorCurrency } from '@/services/billingCalculation.service';
import { recalculateInvoiceFromLineItems } from '@/services/invoiceCalculation.service';
import type { Invoice } from '@/types/invoice.types';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { InvoiceLineItemTable } from './InvoiceLineItemTable';

export function InvoiceDetailView({ invoice }: { invoice: Invoice }): JSX.Element {
  // Derive totals straight from line items so invoice display stays 100% consistent
  const totals = recalculateInvoiceFromLineItems(invoice.lineItems, invoice.taxRatePctPreview);

  return (
    <article className="fv-card relative space-y-6 overflow-hidden p-6 text-xs print:border-0 print:shadow-none">
      <div className="rounded-xl border-2 border-dashed border-coral-deep/40 bg-coral-soft/20 px-4 py-2.5 text-center font-mono text-xs font-extrabold tracking-widest text-coral-ink">
        DEMONSTRATION — NOT A TAX INVOICE
      </div>

      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-navy/10 pb-4">
        <div>
          <span className="font-display text-lg font-bold text-navy">FleetVoice AI</span>
          <span className="ml-2 text-navy-muted">Simulation Billing Statement</span>
          <h2 className="mt-1 font-display text-2xl font-semibold text-navy">
            {invoice.invoiceNumber}
          </h2>
          <p className="text-navy-muted">
            Period: {invoice.billingPeriodLabel} · Issue: {invoice.issueDateIso} · Due:{' '}
            {invoice.dueDateIso}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <StatusBadge
            tone={
              invoice.status === 'Paid'
                ? 'success'
                : invoice.status === 'Past due'
                  ? 'coral'
                  : 'powder'
            }
          >
            {invoice.status}
          </StatusBadge>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-navy px-3.5 py-2 font-semibold text-frost hover:bg-navy-mid"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            Print Demonstration Invoice
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-navy/10 bg-frost/70 p-4">
        <strong className="block text-navy">{invoice.organizationBillingName}</strong>
        <p className="mt-0.5 text-navy-muted">{invoice.billingAddressSummary}</p>
        <p className="mt-1 text-[11px] text-navy-muted">{invoice.notes}</p>
      </div>

      <InvoiceLineItemTable lineItems={invoice.lineItems} currency={invoice.currency} />

      <div className="ml-auto max-w-sm space-y-2 rounded-xl border border-navy/10 bg-frost/60 p-4">
        <div className="flex justify-between">
          <span className="text-navy-muted">Subscription Subtotal</span>
          <strong className="font-mono text-navy">
            {formatMinorCurrency(totals.subscriptionSubtotalMinorUnits, invoice.currency)}
          </strong>
        </div>
        <div className="flex justify-between">
          <span className="text-navy-muted">Metered Usage &amp; Processing</span>
          <strong className="font-mono text-navy">
            {formatMinorCurrency(totals.usageChargesMinorUnits, invoice.currency)}
          </strong>
        </div>
        <div className="flex justify-between">
          <span className="text-navy-muted">Pilot / Corridor Discounts</span>
          <strong className="font-mono text-success">
            -{formatMinorCurrency(totals.discountsMinorUnits, invoice.currency)}
          </strong>
        </div>
        <div className="flex justify-between border-t border-navy/10 pt-2">
          <span className="text-navy-muted">Subtotal</span>
          <strong className="font-mono text-navy">
            {formatMinorCurrency(totals.subtotalMinorUnits, invoice.currency)}
          </strong>
        </div>
        <div className="flex justify-between">
          <span className="text-navy-muted">Illustrative Tax ({invoice.taxRatePctPreview}%)</span>
          <strong className="font-mono text-navy">
            {formatMinorCurrency(totals.taxMinorUnits, invoice.currency)}
          </strong>
        </div>
        <div className="flex justify-between border-t border-navy/15 pt-2 text-sm">
          <strong className="text-navy">Total Demonstration Amount</strong>
          <strong className="font-mono text-navy">
            {formatMinorCurrency(totals.totalMinorUnits, invoice.currency)}
          </strong>
        </div>
      </div>
    </article>
  );
}
