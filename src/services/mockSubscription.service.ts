import { PLAN_FEATURES_MATRIX, SUBSCRIPTION_PLANS } from '@/data/subscriptionPlans.mock';
import type {
  BillingCycle,
  OrganizationSubscription,
  SubscriptionTierId,
} from '@/types/subscription.types';
import { calculateProrationPreviewMinorUnits } from './billingCalculation.service';

export function previewPlanChangeImpact(params: {
  subscription: OrganizationSubscription;
  targetPlanId: SubscriptionTierId;
  targetCycle: BillingCycle;
  currentCounts: {
    voiceAgents: number;
    vehicles: number;
    teamMembers: number;
    voiceMinutesUsed: number;
  };
}): {
  addedFeatures: string[];
  removedFeatures: string[];
  exceedsDowngradeLimits: boolean;
  limitWarnings: string[];
  prorationMinorUnits: number;
  effectiveDatePreview: string;
} {
  const { subscription, targetPlanId, currentCounts } = params;
  const fromPlan = SUBSCRIPTION_PLANS[subscription.planId];
  const toPlan = SUBSCRIPTION_PLANS[targetPlanId];

  const isIncludedIn = (planId: SubscriptionTierId, featIdx: number): boolean => {
    const feat = PLAN_FEATURES_MATRIX[featIdx];
    if (planId === 'starter') return feat.includedInStarter;
    if (planId === 'professional') return feat.includedInProfessional;
    return feat.includedInEnterprise;
  };

  const addedFeatures: string[] = [];
  const removedFeatures: string[] = [];

  PLAN_FEATURES_MATRIX.forEach((feat, idx) => {
    const hadBefore = isIncludedIn(subscription.planId, idx);
    const hasAfter = isIncludedIn(targetPlanId, idx);
    if (!hadBefore && hasAfter) addedFeatures.push(feat.label);
    if (hadBefore && !hasAfter) removedFeatures.push(feat.label);
  });

  const limitWarnings: string[] = [];
  const nextEnt = toPlan.entitlements;

  if (nextEnt.maxVoiceAgents !== null && currentCounts.voiceAgents > nextEnt.maxVoiceAgents) {
    limitWarnings.push(
      `Active voice agents (${currentCounts.voiceAgents}) exceed ${toPlan.name} limit (${nextEnt.maxVoiceAgents}). Existing agents are NOT auto-deleted.`,
    );
  }
  if (nextEnt.maxActiveVehicles !== null && currentCounts.vehicles > nextEnt.maxActiveVehicles) {
    limitWarnings.push(
      `Active vehicles (${currentCounts.vehicles}) exceed ${toPlan.name} limit (${nextEnt.maxActiveVehicles}). Existing fleet records remain preserved.`,
    );
  }
  if (nextEnt.maxTeamMembers !== null && currentCounts.teamMembers > nextEnt.maxTeamMembers) {
    limitWarnings.push(
      `Team members (${currentCounts.teamMembers}) exceed ${toPlan.name} limit (${nextEnt.maxTeamMembers}).`,
    );
  }
  if (
    nextEnt.includedVoiceMinutesPerMonth !== null &&
    currentCounts.voiceMinutesUsed > nextEnt.includedVoiceMinutesPerMonth
  ) {
    limitWarnings.push(
      `Current period voice consumption (${currentCounts.voiceMinutesUsed}m) exceeds ${toPlan.name} allowance (${nextEnt.includedVoiceMinutesPerMonth}m).`,
    );
  }

  const prorationMinorUnits = calculateProrationPreviewMinorUnits({
    fromMonthlyMinorUnits: fromPlan.monthlyEstimateMinorInr,
    toMonthlyMinorUnits: toPlan.monthlyEstimateMinorInr,
    remainingDaysInPeriod: 15,
    totalDaysInPeriod: 30,
  });

  return {
    addedFeatures,
    removedFeatures,
    exceedsDowngradeLimits: limitWarnings.length > 0,
    limitWarnings,
    prorationMinorUnits,
    effectiveDatePreview:
      removedFeatures.length > 0 || limitWarnings.length > 0
        ? `End of current period (${subscription.currentPeriod.endDateIso})`
        : 'Immediate Simulation Preview',
  };
}
