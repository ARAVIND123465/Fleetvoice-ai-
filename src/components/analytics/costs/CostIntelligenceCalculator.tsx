import { Calculator } from 'lucide-react';
import { useCostEstimation } from '@/hooks/useCostEstimation';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function CostIntelligenceCalculator(): JSX.Element {
  const { costAssumption, setCostAssumption, estimate } = useCostEstimation();

  const updateNum = (field: keyof typeof costAssumption, raw: string) => {
    const val = Number(raw);
    if (Number.isNaN(val)) return;
    setCostAssumption({ ...costAssumption, [field]: val });
  };

  return (
    <div className="space-y-6 text-xs">
      <div className="rounded-2xl border border-navy/15 bg-powder-soft/35 p-4 text-navy">
        <strong>Simulation Notice:</strong> {estimate.disclaimer}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          aria-label="Cost estimation assumptions"
          className="fv-card space-y-4 p-5 lg:col-span-5"
        >
          <div className="flex items-center justify-between border-b border-navy/10 pb-2">
            <strong className="inline-flex items-center gap-1.5 font-display text-base font-semibold text-navy">
              <Calculator className="h-4 w-4 text-coral-deep" aria-hidden="true" />
              Configurable Operational Assumptions
            </strong>
            <StatusBadge tone="powder">Transparent Formulas</StatusBadge>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="space-y-1 font-semibold text-navy">
              <span>Calls per Day</span>
              <input
                type="number"
                aria-label="Calls per day"
                min={1}
                max={10000}
                value={costAssumption.callsPerDay}
                onChange={(e) => updateNum('callsPerDay', e.target.value)}
                className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
              />
            </label>

            <label className="space-y-1 font-semibold text-navy">
              <span>Avg Call Duration (mins)</span>
              <input
                type="number"
                step="0.5"
                min={0.5}
                max={30}
                aria-label="Average call duration minutes"
                value={costAssumption.avgCallDurationMinutes}
                onChange={(e) => updateNum('avgCallDurationMinutes', e.target.value)}
                className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
              />
            </label>

            <label className="space-y-1 font-semibold text-navy">
              <span>Manual Coordination Cost / Hour</span>
              <input
                type="number"
                min={1}
                aria-label="Manual coordination cost per hour"
                value={costAssumption.manualCoordinationCostPerHour}
                onChange={(e) => updateNum('manualCoordinationCostPerHour', e.target.value)}
                className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
              />
            </label>

            <label className="space-y-1 font-semibold text-navy">
              <span>Est. AI Cost / Minute</span>
              <input
                type="number"
                step="0.1"
                min={0}
                aria-label="Estimated AI cost per minute"
                value={costAssumption.estimatedAiCostPerMinute}
                onChange={(e) => updateNum('estimatedAiCostPerMinute', e.target.value)}
                className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
              />
            </label>

            <label className="space-y-1 font-semibold text-navy">
              <span>Est. Telephony Cost / Minute</span>
              <input
                type="number"
                step="0.1"
                min={0}
                aria-label="Estimated telephony cost per minute"
                value={costAssumption.estimatedTelephonyCostPerMinute}
                onChange={(e) => updateNum('estimatedTelephonyCostPerMinute', e.target.value)}
                className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
              />
            </label>

            <label className="space-y-1 font-semibold text-navy">
              <span>AI Automation Share (%)</span>
              <input
                type="number"
                min={0}
                max={100}
                aria-label="Estimated automation percentage"
                value={costAssumption.estimatedAutomationPct}
                onChange={(e) => updateNum('estimatedAutomationPct', e.target.value)}
                className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
              />
            </label>

            <label className="space-y-1 font-semibold text-navy">
              <span>Working Days / Month</span>
              <input
                type="number"
                min={1}
                max={31}
                aria-label="Working days per month"
                value={costAssumption.workingDaysPerMonth}
                onChange={(e) => updateNum('workingDaysPerMonth', e.target.value)}
                className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
              />
            </label>

            <label className="space-y-1 font-semibold text-navy">
              <span>Currency Preference</span>
              <select
                aria-label="Currency preference"
                value={costAssumption.currency}
                onChange={(e) =>
                  setCostAssumption({
                    ...costAssumption,
                    currency: e.target.value as 'INR' | 'USD',
                  })
                }
                className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 font-semibold text-navy"
              >
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
              </select>
            </label>
          </div>
        </form>

        <div className="space-y-4 lg:col-span-7">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="dark-surface rounded-card border border-navy bg-navy p-5 text-frost">
              <span className="text-[11px] font-semibold text-powder">
                Estimated Monthly Automation Savings
              </span>
              <strong className="mt-1 block font-display text-3xl font-bold text-coral">
                {estimate.currencySymbol}
                {estimate.monthlyEstimatedSavings.toLocaleString()}
              </strong>
              <p className="mt-1 text-[11px] text-frost/80">
                Est. {estimate.monthlyHoursSaved} manual coordinator hrs/month saved
              </p>
            </div>

            <div className="fv-card p-5">
              <span className="text-[11px] font-semibold text-navy-muted">
                Estimated Annual Projection (Illustrative)
              </span>
              <strong className="mt-1 block font-display text-3xl font-bold text-navy">
                {estimate.currencySymbol}
                {estimate.annualEstimatedSavings.toLocaleString()}
              </strong>
              <p className="mt-1 text-[11px] text-navy-muted">
                Est. {estimate.annualHoursSaved.toLocaleString()} coordinator hrs/year saved
              </p>
            </div>
          </div>

          <div className="fv-card grid grid-cols-2 gap-3 p-5 sm:grid-cols-3">
            {[
              {
                label: 'Remaining Manual Coordination',
                val: estimate.monthlyManualCoordinationCost,
              },
              { label: 'Est. Voice AI Processing', val: estimate.monthlyVoiceAiProcessingCost },
              { label: 'Est. Telephony Cost', val: estimate.monthlyTelephonyCost },
              { label: 'Mock Incident Recovery Cost', val: estimate.monthlyIncidentRecoveryCost },
              { label: 'Mock Warehouse Waiting Cost', val: estimate.monthlyWarehouseWaitingCost },
              { label: 'Mock Vehicle Downtime Cost', val: estimate.monthlyVehicleDowntimeCost },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-navy/10 bg-frost/70 p-3">
                <span className="block text-[10px] font-semibold uppercase text-navy-muted">
                  {item.label}
                </span>
                <strong className="mt-1 block font-mono text-sm font-bold text-navy">
                  {estimate.currencySymbol}
                  {item.val.toLocaleString()}/mo
                </strong>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
