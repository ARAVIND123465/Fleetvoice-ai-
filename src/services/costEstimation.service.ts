import type { CostAssumption, CostEstimate } from '@/types/analytics.types';

/**
 * Deterministic operational cost & efficiency estimator (Frontend Simulation Only).
 * Clearly separates illustrative estimates from verified financial accounting records.
 */
export function calculateOperationalCostEstimate(
  assumption: CostAssumption,
  context: {
    openIncidentsCount: number;
    totalWarehouseWaitingMinutes: number;
    maintenanceOrBreakdownCount: number;
  },
): CostEstimate {
  const safeCallsPerDay = Math.max(0, assumption.callsPerDay);
  const safeDurationMin = Math.max(0, assumption.avgCallDurationMinutes);
  const safeWorkingDays = Math.max(1, assumption.workingDaysPerMonth);
  const safeAutomationFraction =
    Math.min(100, Math.max(0, assumption.estimatedAutomationPct)) / 100;

  const monthlyCalls = safeCallsPerDay * safeWorkingDays;
  const automatedCalls = monthlyCalls * safeAutomationFraction;
  const manualCalls = monthlyCalls - automatedCalls;

  const totalMinutesMonthly = monthlyCalls * safeDurationMin;
  const automatedMinutesMonthly = automatedCalls * safeDurationMin;
  const manualMinutesMonthly = manualCalls * safeDurationMin;

  const baselineManualHours = totalMinutesMonthly / 60;
  const monthlyHoursSaved = Math.round(automatedMinutesMonthly / 60);
  const annualHoursSaved = monthlyHoursSaved * 12;

  const currencyFactor = assumption.currency === 'USD' ? 0.012 : 1;
  const currencySymbol = assumption.currency === 'USD' ? '$' : '₹';

  const baselineManualCost = baselineManualHours * assumption.manualCoordinationCostPerHour;
  const monthlyManualCoordinationCost =
    (manualMinutesMonthly / 60) * assumption.manualCoordinationCostPerHour;
  const monthlyVoiceAiProcessingCost =
    automatedMinutesMonthly * assumption.estimatedAiCostPerMinute;
  const monthlyTelephonyCost = totalMinutesMonthly * assumption.estimatedTelephonyCostPerMinute;

  // Context-derived illustrative disruption overheads (scaled if USD selected)
  const monthlyIncidentRecoveryCost = Math.round(
    context.openIncidentsCount * 3200 * currencyFactor,
  );
  const monthlyWarehouseWaitingCost = Math.round(
    (context.totalWarehouseWaitingMinutes / 60) * 650 * safeWorkingDays * 0.25 * currencyFactor,
  );
  const monthlyVehicleDowntimeCost = Math.round(
    context.maintenanceOrBreakdownCount * 4500 * currencyFactor,
  );

  const automatedCombinedSpend =
    monthlyManualCoordinationCost + monthlyVoiceAiProcessingCost + monthlyTelephonyCost;
  const monthlyEstimatedSavings = Math.round(baselineManualCost - automatedCombinedSpend);
  const annualEstimatedSavings = monthlyEstimatedSavings * 12;

  return {
    monthlyManualCoordinationCost: Math.round(monthlyManualCoordinationCost),
    monthlyVoiceAiProcessingCost: Math.round(monthlyVoiceAiProcessingCost),
    monthlyTelephonyCost: Math.round(monthlyTelephonyCost),
    monthlyIncidentRecoveryCost,
    monthlyWarehouseWaitingCost,
    monthlyVehicleDowntimeCost,
    monthlyEstimatedSavings,
    annualEstimatedSavings,
    monthlyHoursSaved,
    annualHoursSaved,
    currencySymbol,
    disclaimer:
      'Illustrative cost simulation based on user-editable assumptions and mock operational counts. NOT verified accounting figures or commercial telephony/AI market pricing.',
  };
}
