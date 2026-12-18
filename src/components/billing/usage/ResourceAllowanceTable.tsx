import { formatMinorCurrency } from '@/services/billingCalculation.service';
import type { BillingCurrency } from '@/types/billing.types';
import type { UsageMetric } from '@/types/usage.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function ResourceAllowanceTable({
  metrics,
  currency,
}: {
  metrics: ReadonlyArray<UsageMetric>;
  currency: BillingCurrency;
}): JSX.Element {
  return (
    <section className="fv-card overflow-hidden text-xs">
      <div className="border-b border-navy/10 bg-frost/60 px-5 py-3">
        <strong className="font-display text-base font-semibold text-navy">
          Metered Allowances &amp; Resource Counts
        </strong>
        <p className="text-[11px] text-navy-muted">
          Billing limits NEVER block critical incident reporting, safety workflows, or access to
          existing operational records.
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[920px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-navy/10 bg-frost/75 text-[11px] uppercase tracking-wider text-navy-muted">
              <th className="px-4 py-3 font-semibold">Resource</th>
              <th className="px-4 py-3 font-semibold">Kind</th>
              <th className="px-4 py-3 font-semibold">Consumed / Count</th>
              <th className="px-4 py-3 font-semibold">Included Allowance</th>
              <th className="px-4 py-3 font-semibold">Remaining</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 text-right font-semibold">Est. Overage</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-navy/10">
            {metrics.map((m) => (
              <tr key={m.resourceType} className="hover:bg-frost/50">
                <td className="px-4 py-2.5 font-semibold text-navy">{m.label}</td>
                <td className="px-4 py-2.5 text-navy-muted">
                  {m.isMeteredConsumption ? 'Metered volume' : 'Current count'}
                </td>
                <td className="px-4 py-2.5 font-mono text-navy">
                  {m.consumedQuantity.toLocaleString()} {m.unit}
                  {m.nonBillableTestQuantity > 0 ? (
                    <span className="block text-[10px] text-navy-muted">
                      ({m.nonBillableTestQuantity.toLocaleString()} test/waived excluded)
                    </span>
                  ) : null}
                </td>
                <td className="px-4 py-2.5 font-mono text-navy">
                  {m.includedAllowance !== null
                    ? `${m.includedAllowance.toLocaleString()} ${m.unit}`
                    : 'Unlimited'}
                </td>
                <td className="px-4 py-2.5 font-mono text-navy">
                  {m.remainingAllowance !== null
                    ? `${m.remainingAllowance.toLocaleString()} ${m.unit}`
                    : 'Unlimited'}
                </td>
                <td className="px-4 py-2.5">
                  <StatusBadge
                    tone={
                      m.state === 'Overage preview' || m.state === 'Limit reached'
                        ? 'coral'
                        : m.state === 'Within allowance' ||
                            m.state === 'Unlimited demonstration allowance'
                          ? 'success'
                          : 'powder'
                    }
                  >
                    {m.state}
                  </StatusBadge>
                </td>
                <td className="px-4 py-2.5 text-right font-mono font-semibold text-navy">
                  {m.overageQuantity > 0
                    ? formatMinorCurrency(m.estimatedOverageMinorUnits, currency)
                    : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
