import type { CostAssumption } from '@/types/analytics.types';
import type { RiskCategory, ScenarioConfiguration } from '@/types/prediction.types';

export const ANALYTICS_REFERENCE_DATE_ISO = '2026-12-16';

export const DEFAULT_COST_ASSUMPTION: CostAssumption = {
  callsPerDay: 85,
  avgCallDurationMinutes: 3.5,
  manualCoordinationCostPerHour: 450,
  estimatedAiCostPerMinute: 4.5,
  estimatedTelephonyCostPerMinute: 1.2,
  estimatedAutomationPct: 68,
  workingDaysPerMonth: 26,
  currency: 'INR',
};

export const DEFAULT_SCENARIO_CONFIG: ScenarioConfiguration = {
  additionalWarehouseWaitMinutes: 20,
  vehicleAvailabilityPct: 82,
  estimatedRouteDelayMinutes: 15,
  shipmentVolumeMultiplierPct: 100,
  voiceAgentResolutionRatePct: 68,
  avgManualCallDurationMinutes: 4,
  workflowCompletionRatePct: 88,
};

export const SHIPMENT_RISK_HISTORY_BASELINE: Readonly<
  Record<
    string,
    ReadonlyArray<{ timestamp: string; score: number | null; category: RiskCategory; note: string }>
  >
> = {
  'SHP-4812': [
    {
      timestamp: 'Today, 09:00 IST',
      score: 18,
      category: 'Low',
      note: 'Dispatched on schedule from Bengaluru Peenya Depot.',
    },
    {
      timestamp: 'Today, 14:32 IST',
      score: 88,
      category: 'High',
      note: 'Critical breakdown incident INC-904 opened near Salem Toll (+95m revised ETA).',
    },
  ],
  'SHP-4819': [
    {
      timestamp: 'Today, 10:15 IST',
      score: 14,
      category: 'Low',
      note: 'Departed Hosur Manufacturing Zone cleanly.',
    },
    {
      timestamp: 'Today, 14:20 IST',
      score: 62,
      category: 'Medium',
      note: 'Sriperumbudur NH-48 congestion shifted ETA +35m past window.',
    },
  ],
};
