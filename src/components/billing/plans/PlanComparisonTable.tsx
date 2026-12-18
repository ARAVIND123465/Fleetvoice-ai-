import { Check, Minus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PLAN_FEATURES_MATRIX, SUBSCRIPTION_PLANS } from '@/data/subscriptionPlans.mock';
import type { BillingCycle, SubscriptionTierId } from '@/types/subscription.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

const TIER_ORDER: ReadonlyArray<SubscriptionTierId> = ['starter', 'professional', 'enterprise'];

export function PlanComparisonTable({
  currentPlanId,
  cycle,
  onSelectTargetPlan,
}: {
  currentPlanId: SubscriptionTierId;
  cycle: BillingCycle;
  onSelectTargetPlan: (planId: SubscriptionTierId) => void;
}): JSX.Element {
  const rank: Record<SubscriptionTierId, number> = {
    starter: 1,
    professional: 2,
    enterprise: 3,
  };

  return (
    <div className="space-y-6 text-xs">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {TIER_ORDER.map((id) => {
          const plan = SUBSCRIPTION_PLANS[id];
          const isCurrent = id === currentPlanId;
          const isUpgrade = rank[id] > rank[currentPlanId];

          return (
            <article
              key={id}
              className={`fv-card flex flex-col justify-between gap-4 p-5 ${
                isCurrent ? 'border-2 border-navy bg-powder-soft/20' : ''
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <strong className="font-display text-xl font-semibold text-navy">
                    {plan.name}
                  </strong>
                  {isCurrent ? (
                    <StatusBadge tone="powder">Current Plan</StatusBadge>
                  ) : plan.isRecommended ? (
                    <StatusBadge tone="coral">Recommended</StatusBadge>
                  ) : null}
                </div>

                <div className="font-display text-2xl font-bold text-coral-deep">
                  {plan.pricingDisplayLabel}{' '}
                  <span className="font-sans text-[11px] font-normal text-navy-muted">
                    ({cycle} cycle preview)
                  </span>
                </div>

                <p className="text-navy-muted">{plan.tagline}</p>

                <ul className="space-y-1.5 border-t border-navy/10 pt-3 text-[11px] text-navy">
                  <li>
                    Voice Allowance:{' '}
                    <strong>
                      {plan.entitlements.includedVoiceMinutesPerMonth !== null
                        ? `${plan.entitlements.includedVoiceMinutesPerMonth.toLocaleString()} mins/mo`
                        : 'Custom / Unlimited (Sim)'}
                    </strong>
                  </li>
                  <li>
                    Workflow Executions:{' '}
                    <strong>
                      {plan.entitlements.includedWorkflowExecutionsPerMonth?.toLocaleString() ??
                        'Custom'}{' '}
                      /mo
                    </strong>
                  </li>
                  <li>
                    Active Vehicles:{' '}
                    <strong>{plan.entitlements.maxActiveVehicles ?? 'Custom / Unlimited'}</strong> ·
                    Team: <strong>{plan.entitlements.maxTeamMembers ?? 'Unlimited'}</strong>
                  </li>
                  <li>
                    Knowledge Storage:{' '}
                    <strong>{plan.entitlements.includedKnowledgeStorageMb ?? 'Custom'} MB</strong>
                  </li>
                  <li>Support: {plan.entitlements.supportTierLabel}</li>
                </ul>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-navy/10 pt-3">
                {isCurrent ? (
                  <span className="rounded-xl bg-navy/10 px-3 py-2 font-semibold text-navy">
                    Active Workspace Plan
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onSelectTargetPlan(id)}
                    className="btn-primary text-xs"
                  >
                    {isUpgrade ? 'Request Upgrade' : 'Request Downgrade'}
                  </button>
                )}
                <Link
                  to="/demo"
                  className="rounded-xl border border-navy/15 bg-surface px-3 py-2 font-semibold text-navy hover:bg-powder-soft"
                >
                  Contact Sales
                </Link>
              </div>
            </article>
          );
        })}
      </div>

      <div className="fv-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-navy/10 bg-frost/75 text-[11px] uppercase tracking-wider text-navy-muted">
                <th className="px-4 py-3 font-semibold">Feature Capability</th>
                <th className="px-4 py-3 text-center font-semibold">Starter (Custom)</th>
                <th className="px-4 py-3 text-center font-semibold">Professional (Custom)</th>
                <th className="px-4 py-3 text-center font-semibold">Enterprise (Custom)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10">
              {PLAN_FEATURES_MATRIX.map((row) => (
                <tr key={row.id} className="hover:bg-frost/50">
                  <td className="px-4 py-2.5 font-semibold text-navy">{row.label}</td>
                  {[
                    row.includedInStarter,
                    row.includedInProfessional,
                    row.includedInEnterprise,
                  ].map((inc, idx) => (
                    <td key={`${row.id}-${idx}`} className="px-4 py-2.5 text-center">
                      {inc ? (
                        <Check className="mx-auto h-4 w-4 text-success" aria-label="Included" />
                      ) : (
                        <Minus
                          className="mx-auto h-4 w-4 text-navy-muted"
                          aria-label="Not included"
                        />
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
