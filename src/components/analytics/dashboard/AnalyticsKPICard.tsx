import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { AnalyticsMetric } from '@/types/analytics.types';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { MetricComparisonIndicator } from '../metrics/MetricComparisonIndicator';
import { MetricDefinitionTooltip } from '../metrics/MetricDefinitionTooltip';

export function AnalyticsKPICard({ metric }: { metric: AnalyticsMetric }): JSX.Element {
  const tone =
    metric.dataAvailability === 'Available'
      ? 'success'
      : metric.dataAvailability === 'Partial'
        ? 'powder'
        : 'coral';

  return (
    <article className="fv-card flex flex-col justify-between gap-3 p-4 text-xs">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1">
            <span className="truncate font-semibold text-navy-muted">{metric.label}</span>
            <MetricDefinitionTooltip
              label={metric.label}
              definition={metric.definition}
              denominatorDetail={metric.denominatorDetail}
              excludedCount={metric.excludedRecordCount}
            />
          </div>
          <strong className="mt-1 block font-display text-2xl font-bold text-navy">
            {metric.displayValue}
          </strong>
        </div>

        <StatusBadge tone={tone}>{metric.dataAvailability}</StatusBadge>
      </div>

      <p className="text-[11px] text-navy-muted">{metric.denominatorDetail}</p>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-navy/10 pt-2">
        <MetricComparisonIndicator comparison={metric.comparison} />
        {metric.href ? (
          <Link
            to={metric.href}
            aria-label={`Inspect ${metric.label}`}
            className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-coral-deep hover:underline"
          >
            Inspect
            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
          </Link>
        ) : null}
      </div>
    </article>
  );
}
