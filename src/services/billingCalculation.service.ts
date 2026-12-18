import type {
  BillingCurrency,
  BillingEstimate,
  CostEstimationConfiguration,
} from '@/types/billing.types';

const LOCALE_BY_CURRENCY: Readonly<Record<BillingCurrency, string>> = {
  INR: 'en-IN',
  USD: 'en-US',
  EUR: 'en-IE',
  GBP: 'en-GB',
};

/**
 * Formats integer minor units (paise/cents) safely using Intl.NumberFormat.
 * Never performs floating-point arithmetic inside summations.
 */
export function formatMinorCurrency(minorUnits: number | null, currency: BillingCurrency): string {
  if (minorUnits === null || !Number.isFinite(minorUnits)) return 'Custom / Unconfigured';
  const major = minorUnits / 100;
  return new Intl.NumberFormat(LOCALE_BY_CURRENCY[currency], {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(major);
}

/**
 * Sums amounts strictly within a single currency; refuses silent cross-currency addition.
 */
export function sumSameCurrencyMinorUnits(
  items: ReadonlyArray<{ amountMinorUnits: number; currency: BillingCurrency }>,
  expectedCurrency: BillingCurrency,
): { ok: boolean; totalMinorUnits: number; mismatchError?: string } {
  let sum = 0;
  for (const item of items) {
    if (item.currency !== expectedCurrency) {
      return {
        ok: false,
        totalMinorUnits: 0,
        mismatchError: `Cannot sum ${item.currency} into ${expectedCurrency} without an explicit conversion assumption.`,
      };
    }
    sum += Math.round(item.amountMinorUnits);
  }
  return { ok: true, totalMinorUnits: sum };
}

export function calculateProrationPreviewMinorUnits(params: {
  fromMonthlyMinorUnits: number | null;
  toMonthlyMinorUnits: number | null;
  remainingDaysInPeriod: number;
  totalDaysInPeriod?: number;
}): number {
  const {
    fromMonthlyMinorUnits,
    toMonthlyMinorUnits,
    remainingDaysInPeriod,
    totalDaysInPeriod = 30,
  } = params;
  if (fromMonthlyMinorUnits === null || toMonthlyMinorUnits === null || totalDaysInPeriod <= 0) {
    return 0;
  }
  const fraction = Math.max(0, Math.min(1, remainingDaysInPeriod / totalDaysInPeriod));
  return Math.round((toMonthlyMinorUnits - fromMonthlyMinorUnits) * fraction);
}

export function calculateDetailedBillingEstimate(
  config: CostEstimationConfiguration,
): BillingEstimate & { monthlyVoiceMinutes: number } {
  const monthlyCalls = Math.max(0, config.callsPerDay) * Math.max(1, config.workingDaysPerMonth);
  const monthlyVoiceMinutes = Math.round(monthlyCalls * Math.max(0, config.avgCallDurationMinutes));

  // Integer minor unit estimations
  const sttMinor = Math.round(monthlyVoiceMinutes * Math.max(0, config.sttCostPerMinMinorUnits));
  const ttsMinor = Math.round(monthlyVoiceMinutes * Math.max(0, config.ttsCostPerMinMinorUnits));
  const telephonyMinor = Math.round(
    monthlyVoiceMinutes * Math.max(0, config.telephonyCostPerMinMinorUnits),
  );
  const voiceProcessingMinorUnits = sttMinor + ttsMinor + telephonyMinor;

  // Assume ~1.8k input + 0.7k output tokens per average call (illustrative formula)
  const estInputK = monthlyCalls * 1.8;
  const estOutputK = monthlyCalls * 0.7;
  const aiProcessingMinorUnits = Math.round(
    estInputK * Math.max(0, config.llmInputCostPer1kTokensMinorUnits) +
      estOutputK * Math.max(0, config.llmOutputCostPer1kTokensMinorUnits),
  );

  // Assume ~1 workflow run per 1.2 calls + infrastructure allocation
  const estWorkflows = Math.round(monthlyCalls * 0.85);
  const automationMinorUnits = Math.round(
    estWorkflows * Math.max(0, config.workflowRunCostMinorUnits),
  );
  const integrationMinorUnits = Math.round(Math.max(0, config.monthlyInfrastructureMinorUnits));

  const subscriptionBaseMinorUnits = Math.round(Math.max(0, config.monthlySubscriptionMinorUnits));
  const estimatedMonthlyTotalMinorUnits =
    subscriptionBaseMinorUnits +
    voiceProcessingMinorUnits +
    aiProcessingMinorUnits +
    automationMinorUnits +
    integrationMinorUnits;

  return {
    currency: config.currency,
    monthlyVoiceMinutes,
    subscriptionBaseMinorUnits,
    voiceProcessingMinorUnits,
    aiProcessingMinorUnits,
    automationMinorUnits,
    integrationMinorUnits,
    overageMinorUnits: 0,
    estimatedMonthlyTotalMinorUnits,
    estimatedAnnualTotalMinorUnits: estimatedMonthlyTotalMinorUnits * 12,
    disclaimer:
      'Simulated cost projection distinguishing infrastructure provider estimates from Custom customer pricing. Assumed unit rates are illustrative only.',
  };
}
