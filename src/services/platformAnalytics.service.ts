import type { PlatformOrganization, PlatformSubscriptionRecord } from '@/types/superAdmin.types';

export interface EstimatedPlatformEconomics {
  activePaidMRRUsd: number;
  estimatedARRUsd: number;
  totalEstimatedPlatformCostUsd: number;
  estimatedGrossContributionUsd: number;
  contributionMarginPct: number;
  formulaDisclosure: string;
}

export function calculatePlatformEconomics(
  organizations: ReadonlyArray<PlatformOrganization>,
  subscriptions: ReadonlyArray<PlatformSubscriptionRecord>,
): EstimatedPlatformEconomics {
  // Only count subscriptions currently in 'Active' status for recurring MRR
  const activePaidMRRUsd = subscriptions
    .filter((sub) => sub.status === 'Active')
    .reduce((sum, sub) => sum + sub.mrrUsd, 0);

  const estimatedARRUsd = activePaidMRRUsd * 12;

  const totalEstimatedPlatformCostUsd = organizations
    .filter((org) => org.lifecycleStatus !== 'Archived')
    .reduce((sum, org) => sum + org.estMonthlyPlatformCostUsd, 0);

  const estimatedGrossContributionUsd = activePaidMRRUsd - totalEstimatedPlatformCostUsd;
  const contributionMarginPct =
    activePaidMRRUsd > 0
      ? Number(((estimatedGrossContributionUsd / activePaidMRRUsd) * 100).toFixed(1))
      : 0;

  return {
    activePaidMRRUsd,
    estimatedARRUsd,
    totalEstimatedPlatformCostUsd,
    estimatedGrossContributionUsd,
    contributionMarginPct,
    formulaDisclosure:
      'Simulated Gross Contribution = Active Subscription Revenue minus Estimated Direct Voice/AI Infrastructure Cost. Excludes salaries, tax, and G&A — NOT audited GAAP net profit.',
  };
}
