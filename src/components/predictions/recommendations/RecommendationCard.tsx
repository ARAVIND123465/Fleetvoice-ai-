import { ArrowRight, CheckCircle2, Clock, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { OperationalRecommendation } from '@/types/prediction.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function RecommendationCard({
  recommendation,
  onOpenAction,
}: {
  recommendation: OperationalRecommendation;
  onOpenAction: (rec: OperationalRecommendation, mode: 'accept' | 'dismiss' | 'review') => void;
}): JSX.Element {
  const canAct = recommendation.status === 'New' || recommendation.status === 'Under review';

  return (
    <article className="fv-card flex flex-col justify-between gap-3 p-5 text-xs">
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[10px] font-bold text-coral-deep">
              {recommendation.id}
            </span>
            <StatusBadge
              tone={
                recommendation.priority === 'Critical'
                  ? 'coral'
                  : recommendation.priority === 'High'
                    ? 'powder'
                    : 'success'
              }
            >
              {recommendation.priority}
            </StatusBadge>
            <StatusBadge
              tone={recommendation.status === 'Accepted for planning' ? 'success' : 'powder'}
            >
              {recommendation.status}
            </StatusBadge>
          </div>
          <span className="inline-flex items-center gap-1 text-[10px] text-navy-muted">
            <Clock className="h-3 w-3" aria-hidden="true" />
            Expires: {recommendation.expiryTimestamp}
          </span>
        </div>

        <h3 className="font-display text-base font-semibold text-navy">{recommendation.title}</h3>
        <p className="text-navy-muted">{recommendation.description}</p>

        <ul className="list-disc space-y-0.5 pl-4 text-[11px] text-navy">
          {recommendation.supportingEvidence.map((ev) => (
            <li key={ev}>{ev}</li>
          ))}
        </ul>

        <p className="rounded-xl border border-navy/10 bg-frost/70 p-2.5 text-[11px] text-navy">
          <ShieldCheck className="mr-1 inline h-3.5 w-3.5 text-coral-deep" aria-hidden="true" />
          <strong>Required Review:</strong> {recommendation.requiredHumanReview}
        </p>

        {recommendation.linkedApprovalId ? (
          <p className="font-mono text-[11px] font-semibold text-success">
            Queued in Approval Center as {recommendation.linkedApprovalId} (Still awaits approval
            decision)
          </p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-navy/10 pt-3">
        <Link
          to={recommendation.relatedEntityRoute}
          className="inline-flex items-center gap-1 font-semibold text-navy hover:text-coral-deep"
        >
          Inspect {recommendation.relatedEntityType} ({recommendation.relatedEntityId})
          <ArrowRight className="h-3 w-3" aria-hidden="true" />
        </Link>

        {canAct ? (
          <div className="flex flex-wrap items-center gap-1.5">
            {recommendation.status === 'New' ? (
              <button
                type="button"
                onClick={() => onOpenAction(recommendation, 'review')}
                className="rounded-lg border border-navy/15 bg-surface px-2.5 py-1 font-semibold text-navy hover:bg-powder-soft"
              >
                Mark Under Review
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => onOpenAction(recommendation, 'dismiss')}
              className="rounded-lg border border-navy/15 bg-frost px-2.5 py-1 font-semibold text-navy-muted hover:text-navy"
            >
              Dismiss
            </button>
            <button
              type="button"
              onClick={() => onOpenAction(recommendation, 'accept')}
              className="inline-flex items-center gap-1 rounded-lg bg-navy px-2.5 py-1 font-semibold text-frost hover:bg-navy-mid"
            >
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              Accept &amp; Queue Approval
            </button>
          </div>
        ) : null}
      </div>
    </article>
  );
}
