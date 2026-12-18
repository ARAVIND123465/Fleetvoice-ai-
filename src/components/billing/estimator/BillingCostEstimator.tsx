import { Sliders } from 'lucide-react';
import { useBillingEstimate } from '@/hooks/useBillingEstimate';
import { formatMinorCurrency } from '@/services/billingCalculation.service';

export function BillingCostEstimator(): JSX.Element {
  const { costConfig, updateCostConfig, estimate } = useBillingEstimate();

  const updateField = (field: keyof typeof costConfig, value: string | number) => {
    const num = Number(value);
    if (Number.isNaN(num)) return;
    updateCostConfig({ [field]: num });
  };

  return (
    <section className="space-y-5 text-xs">
      <div className="rounded-2xl border border-navy/15 bg-powder-soft/35 p-4 text-navy">
        <strong>Customer vs Infrastructure Distinction:</strong> {estimate.disclaimer}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          aria-label="Billing cost estimator inputs"
          className="fv-card space-y-4 p-5 lg:col-span-6"
        >
          <strong className="inline-flex items-center gap-1.5 font-display text-base font-semibold text-navy">
            <Sliders className="h-4 w-4 text-coral-deep" aria-hidden="true" />
            Configure Voice, AI &amp; Automation Rate Assumptions
          </strong>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="space-y-1 font-semibold text-navy">
              <span>Subscription Base Estimate ({costConfig.currency})</span>
              <input
                type="number"
                min={0}
                value={Math.round(costConfig.monthlySubscriptionMinorUnits / 100)}
                onChange={(e) =>
                  updateField('monthlySubscriptionMinorUnits', Number(e.target.value) * 100)
                }
                className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
              />
            </label>

            <label className="space-y-1 font-semibold text-navy">
              <span>Calls per Day</span>
              <input
                type="number"
                aria-label="Estimator calls per day"
                min={0}
                value={costConfig.callsPerDay}
                onChange={(e) => updateField('callsPerDay', e.target.value)}
                className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
              />
            </label>

            <label className="space-y-1 font-semibold text-navy">
              <span>Avg Call Duration (min)</span>
              <input
                type="number"
                step="0.5"
                min={0.5}
                value={costConfig.avgCallDurationMinutes}
                onChange={(e) => updateField('avgCallDurationMinutes', e.target.value)}
                className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
              />
            </label>

            <label className="space-y-1 font-semibold text-navy">
              <span>Working Days / Month</span>
              <input
                type="number"
                min={1}
                max={31}
                value={costConfig.workingDaysPerMonth}
                onChange={(e) => updateField('workingDaysPerMonth', e.target.value)}
                className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
              />
            </label>

            <label className="space-y-1 font-semibold text-navy">
              <span>STT Rate / Min (Minor Units)</span>
              <input
                type="number"
                min={0}
                value={costConfig.sttCostPerMinMinorUnits}
                onChange={(e) => updateField('sttCostPerMinMinorUnits', e.target.value)}
                className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
              />
            </label>

            <label className="space-y-1 font-semibold text-navy">
              <span>TTS Rate / Min (Minor Units)</span>
              <input
                type="number"
                min={0}
                value={costConfig.ttsCostPerMinMinorUnits}
                onChange={(e) => updateField('ttsCostPerMinMinorUnits', e.target.value)}
                className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
              />
            </label>

            <label className="space-y-1 font-semibold text-navy">
              <span>Telephony Rate / Min (Minor)</span>
              <input
                type="number"
                min={0}
                value={costConfig.telephonyCostPerMinMinorUnits}
                onChange={(e) => updateField('telephonyCostPerMinMinorUnits', e.target.value)}
                className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
              />
            </label>

            <label className="space-y-1 font-semibold text-navy">
              <span>Estimator Currency</span>
              <select
                aria-label="Billing estimator currency"
                value={costConfig.currency}
                onChange={(e) => updateCostConfig({ currency: e.target.value as 'INR' | 'USD' })}
                className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 font-semibold text-navy"
              >
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
              </select>
            </label>
          </div>
        </form>

        <div className="space-y-4 lg:col-span-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="dark-surface rounded-card border border-navy bg-navy p-5 text-frost">
              <span className="text-[11px] text-powder">Est. Monthly Total (Simulated)</span>
              <strong className="mt-1 block font-display text-2xl font-bold text-coral">
                {formatMinorCurrency(estimate.estimatedMonthlyTotalMinorUnits, estimate.currency)}
              </strong>
              <span className="text-[11px] text-frost/80">
                {estimate.monthlyVoiceMinutes.toLocaleString()} est. monthly voice mins
              </span>
            </div>

            <div className="fv-card p-5">
              <span className="text-[11px] text-navy-muted">Est. Annual Run-Rate (12×)</span>
              <strong className="mt-1 block font-display text-2xl font-bold text-navy">
                {formatMinorCurrency(estimate.estimatedAnnualTotalMinorUnits, estimate.currency)}
              </strong>
              <span className="text-[11px] text-navy-muted">Non-binding illustration</span>
            </div>
          </div>

          <div className="fv-card grid grid-cols-2 gap-3 p-4">
            {[
              { label: 'Customer Subscription Est.', val: estimate.subscriptionBaseMinorUnits },
              { label: 'Voice Infra (STT + TTS + SIP)', val: estimate.voiceProcessingMinorUnits },
              { label: 'LLM Token Processing Infra', val: estimate.aiProcessingMinorUnits },
              {
                label: 'Workflow & Integration Infra',
                val: estimate.automationMinorUnits + estimate.integrationMinorUnits,
              },
            ].map((row) => (
              <div key={row.label} className="rounded-xl border border-navy/10 bg-frost/70 p-3">
                <span className="block text-[10px] font-semibold uppercase text-navy-muted">
                  {row.label}
                </span>
                <strong className="mt-1 block font-mono text-sm text-navy">
                  {formatMinorCurrency(row.val, estimate.currency)}
                </strong>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
