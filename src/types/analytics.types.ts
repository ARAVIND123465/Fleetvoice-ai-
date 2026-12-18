import type { VehicleType, WorkspaceRegion } from './fleet.types';
import type { ExtendedIncidentCategory } from './incident.types';
import type { ShipmentCategory } from './shipment.types';

export type AnalyticsDateRangePreset =
  'Today' | 'Yesterday' | 'Last 7 days' | 'Last 30 days' | 'Last 90 days' | 'Custom date range';

export type ComparisonPeriodPreset =
  'Previous period' | 'Previous month' | 'Previous quarter' | 'Custom comparison period';

export interface AnalyticsDateRange {
  preset: AnalyticsDateRangePreset;
  startDateIso: string;
  endDateIso: string;
  comparisonPreset: ComparisonPeriodPreset;
  comparisonStartIso?: string;
  comparisonEndIso?: string;
}

export interface AnalyticsFilter {
  workspaceId: string;
  dateRange: AnalyticsDateRange;
  region: 'All Regions' | WorkspaceRegion;
  vehicleCategory: 'All' | VehicleType;
  shipmentCategory: 'All' | ShipmentCategory;
  customerId: 'All' | string;
  warehouseId: 'All' | string;
  voiceAgentId: 'All' | string;
  incidentCategory: 'All' | ExtendedIncidentCategory;
}

export interface MetricComparison {
  previousValue: number | null;
  percentageChange: number | null;
  trend: 'up' | 'down' | 'flat' | 'unavailable';
  comparisonLabel: string;
  comparisonAvailable: boolean;
}

export interface AnalyticsMetric {
  id: string;
  label: string;
  value: number | null;
  displayValue: string;
  unit: string;
  definition: string;
  denominatorDetail: string;
  dataAvailability: 'Available' | 'Partial' | 'Unavailable';
  excludedRecordCount: number;
  comparison: MetricComparison;
  href?: string;
}

export interface AnalyticsSeriesPoint {
  label: string;
  primary: number;
  secondary?: number;
  target?: number;
}

export interface AnalyticsSeries {
  id: string;
  title: string;
  description: string;
  points: AnalyticsSeriesPoint[];
}

export type DataQualityIssueSeverity = 'Critical' | 'Warning' | 'Informational';

export type DataQualityIssueCategory =
  | 'Missing shipment timestamp'
  | 'Missing delivery outcome'
  | 'Duplicate operational record'
  | 'Invalid vehicle reference'
  | 'Stale tracking record'
  | 'Incomplete warehouse event'
  | 'Missing conversation outcome'
  | 'Unavailable incident resolution timestamp';

export interface DataQualityIssue {
  id: string;
  workspaceId: string;
  issueTitle: string;
  affectedEntityType:
    'Shipment' | 'Vehicle' | 'Tracking' | 'Warehouse' | 'Conversation' | 'Incident';
  affectedEntityId: string;
  category: DataQualityIssueCategory;
  severity: DataQualityIssueSeverity;
  detectedTimestamp: string;
  metricImpactNote: string;
  suggestedReviewAction: string;
}

export interface CostAssumption {
  callsPerDay: number;
  avgCallDurationMinutes: number;
  manualCoordinationCostPerHour: number;
  estimatedAiCostPerMinute: number;
  estimatedTelephonyCostPerMinute: number;
  estimatedAutomationPct: number;
  workingDaysPerMonth: number;
  currency: 'INR' | 'USD';
}

export interface CostEstimate {
  monthlyManualCoordinationCost: number;
  monthlyVoiceAiProcessingCost: number;
  monthlyTelephonyCost: number;
  monthlyIncidentRecoveryCost: number;
  monthlyWarehouseWaitingCost: number;
  monthlyVehicleDowntimeCost: number;
  monthlyEstimatedSavings: number;
  annualEstimatedSavings: number;
  monthlyHoursSaved: number;
  annualHoursSaved: number;
  currencySymbol: '₹' | '$';
  disclaimer: string;
}

export interface WarehousePerformanceSummary {
  warehouseId: string;
  warehouseName: string;
  region: WorkspaceRegion;
  expectedArrivals: number;
  completedArrivals: number;
  vehiclesWaiting: number;
  avgWaitingMinutes: number | null;
  avgLoadingMinutes: number | null;
  avgUnloadingMinutes: number | null;
  delayedDepartures: number;
  waitingThresholdViolations: number;
  warehouseIncidents: number;
}

export interface ExecutiveAnalyticsSummary {
  metrics: {
    totalShipments: AnalyticsMetric;
    completedDeliveries: AnalyticsMetric;
    onTimeDeliveryRate: AnalyticsMetric;
    shipmentDelayRate: AnalyticsMetric;
    fleetUtilization: AnalyticsMetric;
    vehicleAvailability: AnalyticsMetric;
    totalVoiceConversations: AnalyticsMetric;
    aiResolutionRate: AnalyticsMetric;
    humanEscalationRate: AnalyticsMetric;
    avgIncidentResolutionTime: AnalyticsMetric;
    workflowSuccessRate: AnalyticsMetric;
    estimatedOperationalTimeSavings: AnalyticsMetric;
  };
  dataQualityIssues: DataQualityIssue[];
  totalExcludedRecords: number;
  hasAnyRecords: boolean;
}
