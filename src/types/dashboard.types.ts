import type { StatusTone } from '@/components/shared/StatusBadge';
import type { OperationalRegion } from './fleet.types';

export type DateRangeFilter =
  'Today' | 'Yesterday' | 'Last 7 days' | 'Last 30 days' | 'Custom range';

export type AIActionState = 'Proposed' | 'Awaiting approval' | 'Completed' | 'Failed';

export type ApprovalDecisionStatus = 'Pending' | 'Approved' | 'Rejected';

export type SimulationStatus = 'idle' | 'running' | 'paused';

export type KPIIconKey =
  | 'truck'
  | 'navigation'
  | 'users'
  | 'package'
  | 'check-circle'
  | 'clock-alert'
  | 'phone'
  | 'phone-call'
  | 'bot'
  | 'alert-triangle'
  | 'shield-check'
  | 'timer';

export interface KPIItemConfig {
  id: string;
  label: string;
  value: number;
  unit?: string;
  description: string;
  comparisonLabel: string;
  comparisonDirection: 'up' | 'down' | 'neutral';
  tooltip: string;
  icon: KPIIconKey;
  to: string;
  tone: StatusTone;
  sparkline: ReadonlyArray<number>;
}

export interface AIActivityEvent {
  id: string;
  workspaceId: string;
  region: Exclude<OperationalRegion, 'All Regions'>;
  voiceAgent: string;
  actionType: string;
  relatedEntity: string;
  timestamp: string;
  status: AIActionState;
  requiresApproval: boolean;
  operationalSummary: string;
  executionResult: string;
}

export interface ApprovalRequestItem {
  id: string;
  workspaceId: string;
  region: Exclude<OperationalRegion, 'All Regions'>;
  relatedIncidentId: string;
  requestTitle: string;
  description: string;
  requestingAgent: string;
  priority: 'Critical' | 'High' | 'Medium';
  operationalImpact: string;
  createdTime: string;
  decisionStatus: ApprovalDecisionStatus;
  decidedBy?: string;
}

export interface QuickActionItem {
  id: string;
  label: string;
  description: string;
  to: string;
}

export interface DailyCallChartPoint {
  day: string;
  calls: number;
  aiResolved: number;
}

export interface ResolutionOutcomeChartPoint {
  outcome: string;
  count: number;
}

export interface ShipmentPerfChartPoint {
  status: string;
  count: number;
}

export interface FleetUtilizationChartPoint {
  state: string;
  vehicles: number;
}

export interface IncidentTrendChartPoint {
  period: string;
  incidents: number;
  avgResolutionMins: number;
}

export interface LanguageDistChartPoint {
  language: string;
  calls: number;
}

export interface DashboardMetricsSummary {
  kpis: ReadonlyArray<KPIItemConfig>;
  dailyCallsSeries: ReadonlyArray<DailyCallChartPoint>;
  resolutionOutcomeSeries: ReadonlyArray<ResolutionOutcomeChartPoint>;
  shipmentPerformanceSeries: ReadonlyArray<ShipmentPerfChartPoint>;
  fleetUtilizationSeries: ReadonlyArray<FleetUtilizationChartPoint>;
  incidentTrendSeries: ReadonlyArray<IncidentTrendChartPoint>;
  languageDistributionSeries: ReadonlyArray<LanguageDistChartPoint>;
}
