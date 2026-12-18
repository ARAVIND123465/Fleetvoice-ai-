import type { AnalyticsDateRangePreset, ComparisonPeriodPreset } from './analytics.types';

export type ReportCategory =
  | 'Executive Operations Report'
  | 'Shipment Performance Report'
  | 'Fleet Utilization Report'
  | 'Voice AI Performance Report'
  | 'Incident Resolution Report'
  | 'Warehouse Performance Report'
  | 'Workflow Automation Report'
  | 'Predictive Risk Report'
  | 'Operational Cost Report'
  | 'Custom Report';

export type ReportStatus = 'Draft' | 'Saved Preview' | 'Archived';

export interface ReportConfiguration {
  title: string;
  category: ReportCategory;
  datePreset: AnalyticsDateRangePreset;
  comparisonPreset: ComparisonPeriodPreset;
  regionFilter: string;
  selectedMetricIds: string[];
  selectedChartIds: string[];
  demonstrationNotes: string;
}

export interface AnalyticsReport {
  id: string;
  workspaceId: string;
  name: string;
  category: ReportCategory;
  dateRangeSummary: string;
  createdBy: string;
  createdAt: string;
  lastModifiedAt: string;
  status: ReportStatus;
  config: ReportConfiguration;
}
