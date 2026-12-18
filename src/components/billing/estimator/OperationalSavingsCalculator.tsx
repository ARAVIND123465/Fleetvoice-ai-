import { useCostEstimation } from '@/hooks/useCostEstimation';

export function OperationalSavingsCalculator(): JSX.Element {
  const { costAssumption, estimate } = useCostEstimation();
  const isNegative = estimate.monthlyEstimatedSavings < 0;

  return (
    <section className="fv-card space-y-4 p-5 text-xs">
      <div className="border-b border-navy/10 pb-2.5">
        <strong className="block font-display text-base font-semibold text-navy">
          Operational Savings Comparison (Shared Task 18 Model)
        </strong>
        <p className="text-[11px] text-navy-muted">
          No ROI guarantees. Supports negative net savings cleanly when assumed AI + telephony
          processing costs exceed manual coordination wages.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-navy/10 bg-frost/70 p-3">
          <span className="text-[10px] text-navy-muted">Voice AI + Telephony / mo</span>
          <strong className="mt-1 block font-mono text-sm text-navy">
            {estimate.currencySymbol}
            {(
              estimate.monthlyVoiceAiProcessingCost + estimate.monthlyTelephonyCost
            ).toLocaleString()}
          </strong>
        </div>
        <div className="rounded-xl border border-navy/10 bg-frost/70 p-3">
          <span className="text-[10px] text-navy-muted">Remaining Manual Coord. / mo</span>
          <strong className="mt-1 block font-mono text-sm text-navy">
            {estimate.currencySymbol}
            {estimate.monthlyManualCoordinationCost.toLocaleString()}
          </strong>
        </div>
        <div className="rounded-xl border border-navy/10 bg-frost/70 p-3">
          <span className="text-[10px] text-navy-muted">Est. Monthly Net Savings</span>
          <strong
            className={`mt-1 block font-mono text-sm font-bold ${
              isNegative ? 'text-coral-deep' : 'text-success'
            }`}
          >
            {estimate.currencySymbol}
            {estimate.monthlyEstimatedSavings.toLocaleString()}
          </strong>
        </div>
        <div className="rounded-xl border border-navy/10 bg-frost/70 p-3">
          <span className="text-[10px] text-navy-muted">Annual Net Estimate</span>
          <strong className="mt-1 block font-mono text-sm text-navy">
            {estimate.currencySymbol}
            {estimate.annualEstimatedSavings.toLocaleString()} ({estimate.annualHoursSaved} hrs)
          </strong>
        </div>
      </div>

      <p className="text-[11px] text-navy-muted">
        Basis: {costAssumption.callsPerDay} calls/day × {costAssumption.avgCallDurationMinutes}m ×{' '}
        {costAssumption.estimatedAutomationPct}% AI resolution at manual rate{' '}
        {estimate.currencySymbol}
        {costAssumption.manualCoordinationCostPerHour}/hr.
      </p>
    </section>
  );
}
