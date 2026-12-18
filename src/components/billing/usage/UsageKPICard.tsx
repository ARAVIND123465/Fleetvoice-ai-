import { formatMinorCurrency } from '@/services/billingCalculation.service';
import type { BillingCurrency } from '@/types/billing.types';
import type { UsageMetric } from '@/types/usage.types';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { UsageProgressBar } from './UsageProgressBar';

export function UsageKPICard({
  metric,
  currency,
}: {
  metric: UsageMetric;
  currency: BillingCurrency;
}): JSX.Element {
  const tone =
    metric.state === 'Overage preview' || metric.state === 'Limit reached'
      ? 'coral'
      : metric.state === 'Within allowance' || metric.state === 'Unlimited demonstration allowance'
        ? 'success'
        : 'powder';

  return (
    <article className="fv-card space-y-3 p-4 text-xs">
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className="text-[11px] font-semibold text-navy-muted">
            {metric.isMeteredConsumption ? 'Metered Consumption' : 'Concurrent Resource Count'}
          </span>
          <strong className="mt-0.5 block font-display text-lg font-bold text-navy">
            {metric.consumedQuantity.toLocaleString()} {metric.unit}
          </strong>
        </div>
        <StatusBadge tone={tone}>{metric.state}</StatusBadge>
      </div>

      <UsageProgressBar label={metric.label} pct={metric.usagePct} state={metric.state} />

      <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-navy-muted">
        <span>
          Included:{' '}
          <strong className="text-navy">
            {metric.includedAllowance !== null
              ? `${metric.includedAllowance.toLocaleString()} ${metric.unit}`
              : 'Unlimited'}
          </strong>
        </span>
        {metric.overageQuantity > 0 ? (
          <span className="font-semibold text-coral-deep">
            Overage: +{metric.overageQuantity.toLocaleString()} (Est.{' '}
            {formatMinorCurrency(metric.estimatedOverageMinorUnits, currency)})
          </span>
        ) : (
          <span>
            Remaining:{' '}
            {metric.remainingAllowance !== null
              ? `${metric.remainingAllowance.toLocaleString()} ${metric.unit}`
              : 'Unlimited'}
          </span>
        )}
      </div>
    </article>
  );
}
