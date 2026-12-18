import type { AnalyticsMetric } from '@/types/analytics.types';
import type { AnalyticsReport } from '@/types/report.types';

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

export function exportAnalyticsReportToCsv(params: {
  report: AnalyticsReport;
  metrics: ReadonlyArray<AnalyticsMetric>;
}): string {
  const { report, metrics } = params;
  const header = [
    'Report ID',
    'Report Title',
    'Category',
    'Metric ID',
    'Metric Label',
    'Display Value',
    'Data Availability',
    'Previous Period',
    'Delta (%)',
    'Excluded Records',
    'Denominator Definition',
  ];

  const rows = metrics.map((m) =>
    [
      report.id,
      report.name,
      report.category,
      m.id,
      m.label,
      m.displayValue,
      m.dataAvailability,
      m.comparison.previousValue ?? 'Unavailable',
      m.comparison.percentageChange ?? 'Unavailable',
      m.excludedRecordCount,
      m.denominatorDetail,
    ]
      .map(escapeCsvCell)
      .join(','),
  );

  return [header.join(','), ...rows].join('\n');
}
