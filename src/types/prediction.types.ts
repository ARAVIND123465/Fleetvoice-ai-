export type RiskCategory = 'Low' | 'Medium' | 'High' | 'Unknown';

export interface RiskScore {
  numericScore: number | null; // 0..100 illustrative heuristic index (NOT calibrated probability)
  category: RiskCategory;
  scoreDisclaimer: 'Illustrative rule-based risk score (Not a calibrated probability)';
}

export interface RiskFactor {
  id: string;
  label: string;
  impactWeight: number;
  contributingRecordId: string;
  contributingRecordType: 'Shipment' | 'Incident' | 'Tracking' | 'Warehouse' | 'Vehicle';
  evidenceSummary: string;
}

export interface PredictionAssessment {
  id: string;
  workspaceId: string;
  objective: string;
  targetEntityId: string;
  targetEntityLabel: string;
  risk: RiskScore;
  dataCompletenessPct: number;
  dataFreshnessLabel: string;
  missingInputFeatures: string[];
  factors: RiskFactor[];
  assessmentTimestamp: string;
  limitationsNote: string;
  recommendedHumanReview: string;
}

export interface ShipmentDelayAssessment extends PredictionAssessment {
  shipmentId: string;
  shipmentStatus: string;
  customerName: string;
  corridor: string;
  assignedVehicleId: string | null;
  assignedVehicleReg: string | null;
  assignedDriverId: string | null;
  assignedDriverName: string | null;
  currentLocation: string;
  plannedDeliveryTime: string;
  currentEstimatedDeliveryTime: string;
  estimatedDelayRangeMinutes: string;
  priority: string;
  relatedIncidentIds: string[];
  relatedConversationIds: string[];
  historySnapshots: ReadonlyArray<{
    timestamp: string;
    score: number | null;
    category: RiskCategory;
    note: string;
  }>;
}

export type MaintenanceReviewPriority =
  'Routine' | 'Review recommended' | 'High-priority inspection' | 'Insufficient information';

export interface MaintenanceAssessment {
  id: string;
  workspaceId: string;
  vehicleId: string;
  registrationNumber: string;
  vehicleCategory: string;
  odometerKm: number | null;
  lastMaintenanceDate: string;
  nextScheduledMaintenance: string;
  recentBreakdownCount: number;
  openMaintenanceIssues: number;
  reviewPriority: MaintenanceReviewPriority;
  contributingFactors: string[];
  requiresQualifiedInspectionNote: string;
}

export interface WarehouseCongestionAssessment {
  id: string;
  workspaceId: string;
  warehouseId: string;
  warehouseName: string;
  operatingHours: string;
  currentQueueSize: number;
  expectedArrivals: number;
  historicalAvgWaitingMinutes: number | null;
  simulatedWaitingRangeMinutes: string;
  congestionRisk: RiskCategory;
  dataFreshness: string;
  contributingFactors: string[];
  recommendedCoordinationAction: string;
}

export type ForecastCategory =
  | 'Shipment volume'
  | 'Voice conversation volume'
  | 'Incident volume'
  | 'Warehouse arrival volume'
  | 'Fleet utilization'
  | 'Workflow execution volume';

export type ForecastHorizonDays = 7 | 14 | 30;

export interface ForecastPoint {
  dateLabel: string;
  historicalObserved: number | null;
  simulatedForecast: number | null;
  illustrativeLowerBound: number | null;
  illustrativeUpperBound: number | null;
  isForecastStartBoundary?: boolean;
}

export interface ForecastSeries {
  id: string;
  workspaceId: string;
  category: ForecastCategory;
  horizonDays: ForecastHorizonDays;
  unit: string;
  methodologyNote: string;
  points: ForecastPoint[];
}

export type RecommendationCategory =
  | 'Review high-risk shipment'
  | 'Review replacement vehicle availability'
  | 'Investigate warehouse waiting'
  | 'Review vehicle maintenance'
  | 'Review recurring incidents'
  | 'Improve voice agent configuration'
  | 'Review failed workflow nodes'
  | 'Update missing knowledge'
  | 'Review integration failures';

export type RecommendationStatus =
  'New' | 'Under review' | 'Accepted for planning' | 'Dismissed' | 'Expired' | 'Completed';

export interface OperationalRecommendation {
  id: string;
  workspaceId: string;
  title: string;
  description: string;
  category: RecommendationCategory;
  relatedEntityType:
    | 'Shipment'
    | 'Vehicle'
    | 'Warehouse'
    | 'Incident'
    | 'Voice Agent'
    | 'Workflow'
    | 'Knowledge Base'
    | 'Integration';
  relatedEntityId: string;
  relatedEntityRoute: string;
  supportingEvidence: string[];
  priority: 'Critical' | 'High' | 'Medium' | 'Low';
  expectedOperationalBenefit: string;
  requiredHumanReview: string;
  createdTimestamp: string;
  expiryTimestamp: string;
  status: RecommendationStatus;
  linkedApprovalId?: string;
  operatorDecisionNote?: string;
}

export interface ScenarioConfiguration {
  additionalWarehouseWaitMinutes: number;
  vehicleAvailabilityPct: number;
  estimatedRouteDelayMinutes: number;
  shipmentVolumeMultiplierPct: number;
  voiceAgentResolutionRatePct: number;
  avgManualCallDurationMinutes: number;
  workflowCompletionRatePct: number;
}

export interface ScenarioOutcome {
  estimatedAvgDeliveryDelayMinutes: number;
  simulatedRiskIndex: number;
  simulatedRiskCategory: RiskCategory;
  estimatedDailyCoordinationHours: number;
  estimatedMonthlyTimeSavingsHours: number;
  estimatedMonthlyCostDeltaInr: number;
  formulaNotes: string[];
}
