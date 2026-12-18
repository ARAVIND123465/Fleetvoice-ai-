import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { usePlanEntitlements, useSubscription, useUsageMetrics } from '@/hooks';
import { useAuthStore } from '@/stores/auth.store';
import type { BillingCycle, SubscriptionTierId } from '@/types/subscription.types';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { PlanComparisonTable } from '@/components/billing/plans/PlanComparisonTable';
import { SubscriptionChangeWizard } from '@/components/billing/subscription/SubscriptionChangeWizard';

export default function PlansPage(): JSX.Element {
  const navigate = useNavigate();
  const { activeWorkspace, subscription, applyPlanChange } = useSubscription();
  const { resourceCounts, usageSummary } = useUsageMetrics();
  const { canBillingAction } = usePlanEntitlements();
  const actorName = useAuthStore((s) => s.user.fullName);

  const [cycle, setCycle] = useState<BillingCycle>(subscription.billingCycle);
  const [selectedTarget, setSelectedTarget] = useState<SubscriptionTierId | null>(null);
  const [permWarning, setPermWarning] = useState<string | null>(null);

  return (
    <PageContainer className="max-w-[1440px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Tier Comparison`}
        title="Compare Custom Deployment Plans"
        description="Evaluate Starter, Professional, and Enterprise entitlements, illustrative monthly allowances, and feature availability without invented commercial pricing."
        badgeLabel="Custom Pricing Preserved"
        badgeTone="powder"
        actions={
          <Link
            to="/app/billing"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Billing Overview
          </Link>
        }
      />

      <div className="fv-card flex flex-wrap items-center justify-between gap-2 p-4 text-xs">
        <span className="font-semibold text-navy">
          Billing Cycle Preview (Illustrative Terms — No Discount Claims)
        </span>
        <div className="flex gap-1.5">
          {(['Monthly', 'Annual'] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCycle(c)}
              className={`rounded-xl px-3.5 py-1.5 font-semibold ${
                cycle === c
                  ? 'bg-navy text-frost'
                  : 'border border-navy/15 bg-surface text-navy hover:bg-powder-soft'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {permWarning ? (
        <div
          role="alert"
          className="rounded-2xl border border-coral-deep/35 bg-coral-soft/25 px-4 py-3 text-xs font-semibold text-coral-ink"
        >
          {permWarning}
        </div>
      ) : null}

      <PlanComparisonTable
        currentPlanId={subscription.planId}
        cycle={cycle}
        onSelectTargetPlan={(tierId) => {
          if (!canBillingAction('manage:subscription')) {
            setPermWarning(
              'Simulated plan changes require Organization Owner, Organization Administrator, or Billing Administrator role.',
            );
            return;
          }
          setPermWarning(null);
          setSelectedTarget(tierId);
        }}
      />

      {selectedTarget ? (
        <SubscriptionChangeWizard
          subscription={subscription}
          initialTargetPlanId={selectedTarget}
          initialCycle={cycle}
          currentCounts={{
            voiceAgents: resourceCounts.activeVoiceAgents,
            vehicles: resourceCounts.activeVehicles,
            teamMembers: resourceCounts.teamMembers,
            voiceMinutesUsed: usageSummary.metrics.voice_call_minutes.consumedQuantity,
          }}
          onCancel={() => setSelectedTarget(null)}
          onConfirmChange={(res) => {
            applyPlanChange({
              workspaceId: activeWorkspace.id,
              targetPlanId: res.targetPlanId,
              targetCycle: res.targetCycle,
              exceedsDowngradeLimits: res.exceedsDowngradeLimits,
              limitWarnings: res.limitWarnings,
              prorationMinorUnits: res.prorationMinorUnits,
              actorName,
            });
            setSelectedTarget(null);
            navigate('/app/billing/subscription');
          }}
        />
      ) : null}
    </PageContainer>
  );
}
