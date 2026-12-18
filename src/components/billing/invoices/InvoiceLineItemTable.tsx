import { formatMinorCurrency } from '@/services/billingCalculation.service';
import type { BillingCurrency } from '@/types/billing.types';
import type { InvoiceLineItem } from '@/types/invoice.types';

export function InvoiceLineItemTable({
  lineItems,
  currency,
}: {
  lineItems: ReadonlyArray<InvoiceLineItem>;
  currency: BillingCurrency;
}): JSX.Element {
  return (
    <div className="overflow-x-auto rounded-xl border border-navy/10">
      <table className="w-full min-w-[680px] border-collapse text-left text-xs">
        <thead>
          <tr className="border-b border-navy/10 bg-frost/75 text-[11px] uppercase tracking-wider text-navy-muted">
            <th className="px-4 py-2.5 font-semibold">Category</th>
            <th className="px-4 py-2.5 font-semibold">Description</th>
            <th className="px-4 py-2.5 font-semibold">Quantity</th>
            <th className="px-4 py-2.5 font-semibold">Unit Rate</th>
            <th className="px-4 py-2.5 text-right font-semibold">Amount</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-navy/10">
          {lineItems.map((item) => (
            <tr key={item.id} className="hover:bg-frost/50">
              <td className="px-4 py-2.5 font-semibold text-navy">{item.category}</td>
              <td className="px-4 py-2.5 text-navy">{item.description}</td>
              <td className="px-4 py-2.5 font-mono text-navy">
                {item.quantity.toLocaleString()} {item.unitLabel}
              </td>
              <td className="px-4 py-2.5 font-mono text-navy-muted">
                {formatMinorCurrency(item.unitRateMinorUnits, currency)}
              </td>
              <td className="px-4 py-2.5 text-right font-mono font-semibold text-navy">
                {formatMinorCurrency(item.amountMinorUnits, currency)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
