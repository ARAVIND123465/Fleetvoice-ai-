import { z } from 'zod';
import type { AnalyticsDateRangePreset, ComparisonPeriodPreset } from '@/types/analytics.types';
import type { ReportCategory } from '@/types/report.types';

export const DATE_RANGE_PRESETS: ReadonlyArray<AnalyticsDateRangePreset> = [
  'Today',
  'Yesterday',
  'Last 7 days',
  'Last 30 days',
  'Last 90 days',
  'Custom date range',
];

export const COMPARISON_PRESETS: ReadonlyArray<ComparisonPeriodPreset> = [
  'Previous period',
  'Previous month',
  'Previous quarter',
  'Custom comparison period',
];

export const REPORT_CATEGORIES: ReadonlyArray<ReportCategory> = [
  'Executive Operations Report',
  'Shipment Performance Report',
  'Fleet Utilization Report',
  'Voice AI Performance Report',
  'Incident Resolution Report',
  'Warehouse Performance Report',
  'Workflow Automation Report',
  'Predictive Risk Report',
  'Operational Cost Report',
  'Custom Report',
];

export const costAssumptionSchema = z.object({
  callsPerDay: z.coerce.number().int().min(1).max(10000),
  avgCallDurationMinutes: z.coerce.number().min(0.5).max(30),
  manualCoordinationCostPerHour: z.coerce.number().min(1).max(10000),
  estimatedAiCostPerMinute: z.coerce.number().min(0).max(500),
  estimatedTelephonyCostPerMinute: z.coerce.number().min(0).max(500),
  estimatedAutomationPct: z.coerce.number().min(0).max(100),
  workingDaysPerMonth: z.coerce.number().int().min(1).max(31),
  currency: z.enum(['INR', 'USD']),
});

export type CostAssumptionValues = z.infer<typeof costAssumptionSchema>;

export const reportConfigurationSchema = z.object({
  title: z.string().trim().min(3, 'Enter a report title (minimum 3 characters).'),
  category: z.enum([
    'Executive Operations Report',
    'Shipment Performance Report',
    'Fleet Utilization Report',
    'Voice AI Performance Report',
    'Incident Resolution Report',
    'Warehouse Performance Report',
    'Workflow Automation Report',
    'Predictive Risk Report',
    'Operational Cost Report',
    'Custom Report',
  ]),
  datePreset: z.enum([
    'Today',
    'Yesterday',
    'Last 7 days',
    'Last 30 days',
    'Last 90 days',
    'Custom date range',
  ]),
  comparisonPreset: z.enum([
    'Previous period',
    'Previous month',
    'Previous quarter',
    'Custom comparison period',
  ]),
  regionFilter: z.string().min(1),
  selectedMetricIds: z.array(z.string()).min(1, 'Select at least one metric to include.'),
  selectedChartIds: z.array(z.string()).min(1, 'Select at least one chart to include.'),
  demonstrationNotes: z.string().trim().max(500),
});

export type ReportConfigurationValues = z.infer<typeof reportConfigurationSchema>;

export const recommendationReviewSchema = z.object({
  decisionNote: z
    .string()
    .trim()
    .min(4, 'Enter a short planning or dismissal note for the audit trail.'),
});

export type RecommendationReviewValues = z.infer<typeof recommendationReviewSchema>;
