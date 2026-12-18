import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_BILLING_COST_CONFIG } from '@/data/subscriptions.mock';
import {
  calculateDetailedBillingEstimate,
  calculateProrationPreviewMinorUnits,
  formatMinorCurrency,
  sumSameCurrencyMinorUnits,
} from '@/services/billingCalculation.service';
import { calculateOperationalCostEstimate } from '@/services/costEstimation.service';
import { useBillingStore } from '@/stores/billing.store';

describe('Task 19 — Minor-Unit Billing Calculation, Proration, Cross-Currency Guard & Operational Savings', () => {
  beforeEach(() => {
    useBillingStore.getState().resetBillingStore();
  });

  it('formats minor units properly and rejects silent cross-currency addition', () => {
    expect(formatMinorCurrency(5310000, 'INR')).toContain('53,100');
    expect(formatMinorCurrency(250000, 'USD')).toContain('$2,500');
    expect(formatMinorCurrency(null, 'INR')).toBe('Custom / Unconfigured');

    const validSum = sumSameCurrencyMinorUnits(
      [
        { amountMinorUnits: 4200000, currency: 'INR' },
        { amountMinorUnits: 600000, currency: 'INR' },
      ],
      'INR',
    );
    expect(validSum.ok).toBe(true);
    expect(validSum.totalMinorUnits).toBe(4800000);

    const mixedSum = sumSameCurrencyMinorUnits(
      [
        { amountMinorUnits: 4200000, currency: 'INR' },
        { amountMinorUnits: 120000, currency: 'USD' },
      ],
      'INR',
    );
    expect(mixedSum.ok).toBe(false);
    expect(mixedSum.mismatchError).toMatch(/Cannot sum USD into INR/i);
  });

  it('calculates proration previews and detailed infrastructure cost breakdowns with integer rounding', () => {
    expect(
      calculateProrationPreviewMinorUnits({
        fromMonthlyMinorUnits: 4200000,
        toMonthlyMinorUnits: 9000000,
        remainingDaysInPeriod: 15,
        totalDaysInPeriod: 30,
      }),
    ).toBe(2400000);

    expect(
      calculateProrationPreviewMinorUnits({
        fromMonthlyMinorUnits: 4200000,
        toMonthlyMinorUnits: 1800000,
        remainingDaysInPeriod: 45,
        totalDaysInPeriod: 30,
      }),
    ).toBe(-2400000);

    const estimate = calculateDetailedBillingEstimate(DEFAULT_BILLING_COST_CONFIG);
    const expectedTotal =
      estimate.subscriptionBaseMinorUnits +
      estimate.voiceProcessingMinorUnits +
      estimate.aiProcessingMinorUnits +
      estimate.automationMinorUnits +
      estimate.integrationMinorUnits;
    expect(estimate.estimatedMonthlyTotalMinorUnits).toBe(expectedTotal);
    expect(estimate.estimatedAnnualTotalMinorUnits).toBe(expectedTotal * 12);
    expect(estimate.disclaimer).toMatch(/Assumed unit rates are illustrative only/i);

    useBillingStore.getState().updateCostConfig({ callsPerDay: 200 });
    const updatedEstimate = calculateDetailedBillingEstimate(useBillingStore.getState().costConfig);
    expect(updatedEstimate.monthlyVoiceMinutes).toBeGreaterThan(estimate.monthlyVoiceMinutes);
  });

  it('computes negative net savings cleanly when assumed AI + telephony exceeds manual rate', () => {
    const negResult = calculateOperationalCostEstimate(
      {
        currency: 'INR',
        callsPerDay: 50,
        avgCallDurationMinutes: 4,
        workingDaysPerMonth: 25,
        estimatedAutomationPct: 80,
        manualCoordinationCostPerHour: 120,
        estimatedAiCostPerMinute: 12,
        estimatedTelephonyCostPerMinute: 3,
      },
      {
        openIncidentsCount: 2,
        totalWarehouseWaitingMinutes: 60,
        maintenanceOrBreakdownCount: 1,
      },
    );
    expect(negResult.monthlyEstimatedSavings).toBeLessThan(0);
    expect(negResult.annualEstimatedSavings).toBe(negResult.monthlyEstimatedSavings * 12);
  });
});
