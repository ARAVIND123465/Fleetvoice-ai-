import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { ShipmentDelayAssessment } from '@/types/prediction.types';
import { RiskScoreIndicator } from './RiskScoreIndicator';

export function RiskAssessmentCard({
  assessment,
  onInspect,
}: {
  assessment: ShipmentDelayAssessment;
  onInspect?: (item: ShipmentDelayAssessment) => void;
}): JSX.Element {
  return (
    <article className="fv-card flex flex-col justify-between gap-3 p-4 text-xs">
      <div className="space-y-2">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <Link
              to={`/app/predictions/shipments/${assessment.shipmentId}`}
              className="font-display text-base font-semibold text-navy hover:text-coral-deep"
            >
              {assessment.shipmentId}
            </Link>
            <span className="block text-[11px] text-navy-muted">
              {assessment.customerName} · {assessment.corridor}
            </span>
          </div>
          <RiskScoreIndicator risk={assessment.risk} />
        </div>

        <p className="text-navy">
          Status: <strong>{assessment.shipmentStatus}</strong> · Est. Delay:{' '}
          <strong className="font-mono">{assessment.estimatedDelayRangeMinutes}</strong>
        </p>

        <p className="text-[11px] text-navy-muted">
          Data Completeness: {assessment.dataCompletenessPct}% · Tracking:{' '}
          {assessment.dataFreshnessLabel}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-navy/10 pt-2.5">
        <span className="text-[10px] font-semibold uppercase text-navy-muted">
          Rule-based score (Not calibrated probability)
        </span>
        <div className="flex items-center gap-2">
          {onInspect ? (
            <button
              type="button"
              onClick={() => onInspect(assessment)}
              className="font-semibold text-navy hover:text-coral-deep"
            >
              Quick Drawer
            </button>
          ) : null}
          <Link
            to={`/app/predictions/shipments/${assessment.shipmentId}`}
            className="inline-flex items-center gap-1 font-semibold text-coral-deep hover:underline"
          >
            Risk Detail
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
