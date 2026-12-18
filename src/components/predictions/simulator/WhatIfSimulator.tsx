import { RotateCcw, Sliders } from 'lucide-react';
import { usePredictionAssessment } from '@/hooks/usePredictionAssessment';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function WhatIfSimulator(): JSX.Element {
  const { scenarioConfig, scenarioOutcome, updateScenarioConfig, resetScenarioConfig } =
    usePredictionAssessment();

  return (
    <section
      aria-label="What-If Operational Scenario Simulator"
      className="dark-surface rounded-card border border-navy bg-navy p-6 text-xs text-frost shadow-lg"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-frost/15 pb-3">
        <div>
          <strong className="inline-flex items-center gap-2 font-display text-lg font-semibold text-frost">
            <Sliders className="h-4 w-4 text-coral" aria-hidden="true" />
            Interactive What-If Operational Scenario Simulator
          </strong>
          <p className="text-[11px] text-powder">
            Adjust fictional variables below — scenario calculations remain completely isolated from
            live workspace shipments, fleet, and incidents.
          </p>
        </div>

        <button
          type="button"
          onClick={resetScenarioConfig}
          className="inline-flex items-center gap-1 rounded-xl border border-frost/20 bg-surface/10 px-3 py-1.5 font-semibold text-frost hover:bg-surface/20"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          Reset Baseline
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-7">
          {[
            {
              key: 'additionalWarehouseWaitMinutes' as const,
              label: 'Additional Warehouse Wait (min)',
              min: 0,
              max: 120,
              step: 5,
              suffix: 'm',
            },
            {
              key: 'vehicleAvailabilityPct' as const,
              label: 'Vehicle Availability (%)',
              min: 40,
              max: 100,
              step: 2,
              suffix: '%',
            },
            {
              key: 'estimatedRouteDelayMinutes' as const,
              label: 'Estimated Corridor Route Delay (min)',
              min: 0,
              max: 120,
              step: 5,
              suffix: 'm',
            },
            {
              key: 'shipmentVolumeMultiplierPct' as const,
              label: 'Shipment Volume Multiplier (%)',
              min: 50,
              max: 200,
              step: 10,
              suffix: '%',
            },
            {
              key: 'voiceAgentResolutionRatePct' as const,
              label: 'Voice AI Resolution Rate (%)',
              min: 10,
              max: 95,
              step: 5,
              suffix: '%',
            },
            {
              key: 'avgManualCallDurationMinutes' as const,
              label: 'Avg Manual Call Duration (min)',
              min: 1,
              max: 15,
              step: 0.5,
              suffix: 'm',
            },
            {
              key: 'workflowCompletionRatePct' as const,
              label: 'Workflow Completion Rate (%)',
              min: 50,
              max: 100,
              step: 2,
              suffix: '%',
            },
          ].map((ctrl) => (
            <label
              key={ctrl.key}
              className="space-y-1.5 rounded-xl border border-frost/15 bg-navy-mid/70 p-3"
            >
              <div className="flex items-center justify-between font-semibold text-powder">
                <span>{ctrl.label}</span>
                <span className="font-mono text-coral">
                  {scenarioConfig[ctrl.key]}
                  {ctrl.suffix}
                </span>
              </div>
              <input
                type="range"
                aria-label={ctrl.label}
                min={ctrl.min}
                max={ctrl.max}
                step={ctrl.step}
                value={scenarioConfig[ctrl.key]}
                onChange={(e) => updateScenarioConfig({ [ctrl.key]: Number(e.target.value) })}
                className="w-full accent-coral"
              />
            </label>
          ))}
        </div>

        <div className="space-y-3 rounded-2xl border border-frost/15 bg-navy-mid/80 p-4 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-frost/15 pb-2">
            <strong className="font-display text-base font-semibold text-frost">
              Simulated Scenario Outcome
            </strong>
            <StatusBadge
              tone={
                scenarioOutcome.simulatedRiskCategory === 'High'
                  ? 'coral'
                  : scenarioOutcome.simulatedRiskCategory === 'Medium'
                    ? 'powder'
                    : 'success'
              }
            >
              {scenarioOutcome.simulatedRiskCategory} Risk ({scenarioOutcome.simulatedRiskIndex}
              /100)
            </StatusBadge>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-xl border border-frost/10 bg-navy p-3">
              <span className="text-[10px] text-powder">Est. Delivery Delay</span>
              <strong className="mt-1 block font-mono text-lg text-frost">
                +{scenarioOutcome.estimatedAvgDeliveryDelayMinutes} mins
              </strong>
            </div>
            <div className="rounded-xl border border-frost/10 bg-navy p-3">
              <span className="text-[10px] text-powder">Coordination Workload</span>
              <strong className="mt-1 block font-mono text-lg text-frost">
                {scenarioOutcome.estimatedDailyCoordinationHours} hrs/day
              </strong>
            </div>
            <div className="rounded-xl border border-frost/10 bg-navy p-3">
              <span className="text-[10px] text-powder">Est. Time Savings</span>
              <strong className="mt-1 block font-mono text-lg text-coral">
                {scenarioOutcome.estimatedMonthlyTimeSavingsHours} hrs/mo
              </strong>
            </div>
            <div className="rounded-xl border border-frost/10 bg-navy p-3">
              <span className="text-[10px] text-powder">Est. Monthly Cost Delta</span>
              <strong className="mt-1 block font-mono text-lg text-frost">
                ₹{scenarioOutcome.estimatedMonthlyCostDeltaInr.toLocaleString()}
              </strong>
            </div>
          </div>

          <div className="space-y-1 rounded-xl border border-frost/10 bg-navy p-3 text-[11px] text-powder">
            <strong className="block text-frost">Transparent Calculation Formulas:</strong>
            {scenarioOutcome.formulaNotes.map((fn) => (
              <p key={fn}>• {fn}</p>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
