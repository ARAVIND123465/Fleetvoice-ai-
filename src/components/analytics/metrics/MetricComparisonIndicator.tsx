import { Minus, TrendingDown, TrendingUp } from 'lucide-react';
import type { MetricComparison } from '@/types/analytics.types';

export function MetricComparisonIndicator({
  comparison,
}: {
  comparison: MetricComparison;
}): JSX.Element {
  if (!comparison.comparisonAvailable || comparison.percentageChange === null) {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-navy-muted">
        <Minus className="h-3 w-3" aria-hidden="true" />
        Comparison unavailable ({comparison.comparisonLabel})
      </span>
    );
  }

  const isPositive = comparison.percentageChange > 0;
  const isNegative = comparison.percentageChange < 0;

  return (
    <span
      className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
        isPositive ? 'text-success' : isNegative ? 'text-coral-deep' : 'text-navy-muted'
      }`}
    >
      {isPositive ? (
        <TrendingUp className="h-3 w-3" aria-hidden="true" />
      ) : isNegative ? (
        <TrendingDown className="h-3 w-3" aria-hidden="true" />
      ) : (
        <Minus className="h-3 w-3" aria-hidden="true" />
      )}
      <span>
        {isPositive ? `+${comparison.percentageChange}%` : `${comparison.percentageChange}%`} vs{' '}
        {comparison.comparisonLabel}
      </span>
    </span>
  );
}
