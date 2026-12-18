import { useState } from 'react';
import { AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight } from 'lucide-react';
import { SUBSCRIPTION_PLANS } from '@/data/subscriptionPlans.mock';
import { formatMinorCurrency } from '@/services/billingCalculation.service';
import { previewPlanChangeImpact } from '@/services/mockSubscription.service';
import type {
  BillingCycle,
  OrganizationSubscription,
  SubscriptionTierId,
} from '@/types/subscription.types';

const WIZARD_STEPS = [
  'Select Target Plan',
  'Review Current Usage',
  'Compare Feature Changes',
  'Review Allowance Changes',
  'Review Illustrative Billing Impact',
  'Confirm Simulated Plan Change',
] as const;

export function SubscriptionChangeWizard({
  subscription,
  initialTargetPlanId,
  initialCycle,
  currentCounts,
  onConfirmChange,
  onCancel,
}: {
  subscription: OrganizationSubscription;
  initialTargetPlanId: SubscriptionTierId;
  initialCycle: BillingCycle;
  currentCounts: {
    voiceAgents: number;
    vehicles: number;
    teamMembers: number;
    voiceMinutesUsed: number;
  };
  onConfirmChange: (params: {
    targetPlanId: SubscriptionTierId;
    targetCycle: BillingCycle;
    exceedsDowngradeLimits: boolean;
    limitWarnings: string[];
    prorationMinorUnits: number;
  }) => void;
  onCancel: () => void;
}): JSX.Element {
  const [step, setStep] = useState(0);
  const [targetPlanId, setTargetPlanId] = useState<SubscriptionTierId>(initialTargetPlanId);
  const [targetCycle, setTargetCycle] = useState<BillingCycle>(initialCycle);

  const impact = previewPlanChangeImpact({
    subscription,
    targetPlanId,
    targetCycle,
    currentCounts,
  });

  const currentPlan = SUBSCRIPTION_PLANS[subscription.planId];
  const nextPlan = SUBSCRIPTION_PLANS[targetPlanId];

  return (
    <section
      aria-label="Subscription change wizard"
      className="fv-card space-y-5 border-2 border-navy/20 p-6 text-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy/10 pb-3">
        <div>
          <span className="font-mono text-[10px] font-bold uppercase text-coral-deep">
            Step {step + 1} of {WIZARD_STEPS.length} · Simulated Plan Change
          </span>
          <h3 className="font-display text-lg font-semibold text-navy">{WIZARD_STEPS[step]}</h3>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl border border-navy/15 px-3 py-1.5 font-semibold text-navy hover:bg-powder-soft"
        >
          Close Wizard
        </button>
      </div>

      {step === 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="space-y-1 font-semibold text-navy">
            <span>Target Plan</span>
            <select
              aria-label="Target subscription plan"
              value={targetPlanId}
              onChange={(e) => setTargetPlanId(e.target.value as SubscriptionTierId)}
              className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
            >
              <option value="starter">Starter (Custom)</option>
              <option value="professional">Professional (Custom)</option>
              <option value="enterprise">Enterprise (Custom)</option>
            </select>
          </label>

          <label className="space-y-1 font-semibold text-navy">
            <span>Billing Cycle Preference</span>
            <select
              aria-label="Target billing cycle"
              value={targetCycle}
              onChange={(e) => setTargetCycle(e.target.value as BillingCycle)}
              className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
            >
              <option value="Monthly">Monthly</option>
              <option value="Annual">Annual</option>
            </select>
          </label>
        </div>
      ) : null}

      {step === 1 ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-navy/10 bg-frost/70 p-3">
            <span className="text-[11px] text-navy-muted">Voice Minutes</span>
            <strong className="block font-mono text-sm text-navy">
              {currentCounts.voiceMinutesUsed} mins
            </strong>
          </div>
          <div className="rounded-xl border border-navy/10 bg-frost/70 p-3">
            <span className="text-[11px] text-navy-muted">Active Vehicles</span>
            <strong className="block font-mono text-sm text-navy">{currentCounts.vehicles}</strong>
          </div>
          <div className="rounded-xl border border-navy/10 bg-frost/70 p-3">
            <span className="text-[11px] text-navy-muted">Active Voice Agents</span>
            <strong className="block font-mono text-sm text-navy">
              {currentCounts.voiceAgents}
            </strong>
          </div>
          <div className="rounded-xl border border-navy/10 bg-frost/70 p-3">
            <span className="text-[11px] text-navy-muted">Team Members</span>
            <strong className="block font-mono text-sm text-navy">
              {currentCounts.teamMembers}
            </strong>
          </div>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-success/25 bg-success-soft p-3">
            <strong className="block text-success">
              Added Capabilities ({impact.addedFeatures.length})
            </strong>
            <ul className="mt-1 list-disc pl-4 text-navy">
              {impact.addedFeatures.length > 0 ? (
                impact.addedFeatures.map((f) => <li key={f}>{f}</li>)
              ) : (
                <li>No additional modules unlocked</li>
              )}
            </ul>
          </div>
          <div className="rounded-xl border border-coral-deep/25 bg-coral-soft/25 p-3">
            <strong className="block text-coral-ink">
              Removed Features ({impact.removedFeatures.length})
            </strong>
            <ul className="mt-1 list-disc pl-4 text-navy">
              {impact.removedFeatures.length > 0 ? (
                impact.removedFeatures.map((f) => <li key={f}>{f}</li>)
              ) : (
                <li>No capabilities removed</li>
              )}
            </ul>
          </div>
        </div>
      ) : null}

      {step === 3 ? (
        <div className="space-y-3">
          <p className="text-navy">
            {currentPlan.displayBadge} → <strong>{nextPlan.displayBadge}</strong> · Voice limit:{' '}
            <strong>
              {nextPlan.entitlements.includedVoiceMinutesPerMonth ?? 'Unlimited (Sim)'} mins/mo
            </strong>
          </p>
          {impact.exceedsDowngradeLimits ? (
            <div
              role="alert"
              className="rounded-xl border border-coral-deep/35 bg-coral-soft/30 p-3 text-navy"
            >
              <strong className="inline-flex items-center gap-1.5 text-coral-ink">
                <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                Downgrade Resource Limit Warning (Existing Records Preserved)
              </strong>
              <ul className="mt-1 list-disc pl-5 text-[11px]">
                {impact.limitWarnings.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="font-semibold text-success">
              Current workspace counts fit cleanly inside {nextPlan.name} allowances.
            </p>
          )}
        </div>
      ) : null}

      {step === 4 ? (
        <div className="space-y-2 rounded-xl border border-navy/15 bg-frost/70 p-4">
          <p>
            Effective Date Preview: <strong>{impact.effectiveDatePreview}</strong>
          </p>
          <p>
            Illustrative Proration Benchmark Delta:{' '}
            <strong className="font-mono">
              {formatMinorCurrency(impact.prorationMinorUnits, 'INR')}
            </strong>{' '}
            (Custom commercial terms confirmed during onboarding; no card/account charged here.)
          </p>
        </div>
      ) : null}

      {step === 5 ? (
        <div className="space-y-2 rounded-xl border border-powder-deep/35 bg-powder-soft/35 p-4 text-navy">
          <strong>Confirm Simulated Plan Transition</strong>
          <p>
            Applies <strong>{nextPlan.displayBadge}</strong> ({targetCycle}) cleanly inside browser
            simulation state. Zero existing operational records are deleted and zero checkout
            payments occur.
          </p>
        </div>
      ) : null}

      <div className="flex items-center justify-between border-t border-navy/10 pt-3">
        <button
          type="button"
          disabled={step === 0}
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-navy/15 bg-surface px-3 font-semibold text-navy disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          Back
        </button>

        {step < WIZARD_STEPS.length - 1 ? (
          <button
            type="button"
            onClick={() => setStep((s) => Math.min(WIZARD_STEPS.length - 1, s + 1))}
            className="btn-primary inline-flex min-h-[36px] items-center gap-1 text-xs"
          >
            Continue
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() =>
              onConfirmChange({
                targetPlanId,
                targetCycle,
                exceedsDowngradeLimits: impact.exceedsDowngradeLimits,
                limitWarnings: impact.limitWarnings,
                prorationMinorUnits: impact.prorationMinorUnits,
              })
            }
            className="btn-primary inline-flex min-h-[36px] items-center gap-1.5 text-xs"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Apply Simulated Plan Change
          </button>
        )}
      </div>
    </section>
  );
}
