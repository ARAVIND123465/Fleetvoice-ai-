import { Info } from 'lucide-react';
import type { PredictionAssessment } from '@/types/prediction.types';

export function RiskFactorPanel({ assessment }: { assessment: PredictionAssessment }): JSX.Element {
  return (
    <section className="fv-card space-y-4 p-5 text-xs">
      <div className="border-b border-navy/10 pb-3">
        <strong className="block font-display text-base font-semibold text-navy">
          Transparent Risk Explainability &amp; Limitations
        </strong>
        <p className="mt-0.5 text-[11px] text-navy-muted">
          Objective: {assessment.objective} ({assessment.risk.scoreDisclaimer})
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-navy/10 bg-frost/70 p-3">
          <span className="text-[10px] font-bold uppercase text-navy-muted">Data Freshness</span>
          <strong className="mt-1 block text-navy">{assessment.dataFreshnessLabel}</strong>
        </div>
        <div className="rounded-xl border border-navy/10 bg-frost/70 p-3">
          <span className="text-[10px] font-bold uppercase text-navy-muted">Data Completeness</span>
          <strong className="mt-1 block font-mono text-navy">
            {assessment.dataCompletenessPct}%
          </strong>
        </div>
        <div className="rounded-xl border border-navy/10 bg-frost/70 p-3">
          <span className="text-[10px] font-bold uppercase text-navy-muted">Missing Features</span>
          <strong className="mt-1 block text-navy">
            {assessment.missingInputFeatures.length > 0
              ? assessment.missingInputFeatures.join(', ')
              : 'All expected demo fields present'}
          </strong>
        </div>
      </div>

      <div className="space-y-2">
        <strong className="text-navy">
          Contributing Rule Factors ({assessment.factors.length})
        </strong>
        {assessment.factors.length === 0 ? (
          <p className="rounded-xl border border-navy/10 bg-frost/60 p-3 text-navy-muted">
            No risk-elevating exception rules triggered in current mock records.
          </p>
        ) : (
          <ul className="space-y-2">
            {assessment.factors.map((f) => (
              <li
                key={f.id}
                className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-navy/10 bg-frost/65 p-3"
              >
                <div className="min-w-0 flex-1">
                  <strong className="block text-navy">{f.label}</strong>
                  <p className="mt-0.5 text-[11px] text-navy-muted">
                    Source: {f.contributingRecordType} ({f.contributingRecordId}) —{' '}
                    {f.evidenceSummary}
                  </p>
                </div>
                <span className="rounded-lg bg-coral-soft px-2 py-0.5 font-mono font-bold text-coral-ink">
                  +{f.impactWeight} pts
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="rounded-xl border border-powder-deep/30 bg-powder-soft/30 p-3 text-navy">
        <span className="inline-flex items-center gap-1 font-semibold">
          <Info className="h-3.5 w-3.5 text-coral-deep" aria-hidden="true" />
          Human Review &amp; Methodology Note:
        </span>{' '}
        {assessment.recommendedHumanReview} — Deterministic rule rules only; does not claim SHAP or
        LIME explanations or trained ML weights.
      </div>
    </section>
  );
}
