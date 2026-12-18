import { Download, Printer } from 'lucide-react';
import { exportAnalyticsReportToCsv } from '@/services/reportExport.service';
import type { AnalyticsMetric } from '@/types/analytics.types';
import type { AnalyticsReport } from '@/types/report.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function ReportPreview({
  report,
  metrics,
}: {
  report: AnalyticsReport;
  metrics: ReadonlyArray<AnalyticsMetric>;
}): JSX.Element {
  const includedMetrics = metrics.filter((m) => report.config.selectedMetricIds.includes(m.id));

  const handleExportCsv = () => {
    const csv = exportAnalyticsReportToCsv({ report, metrics: includedMetrics });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${report.id.toLowerCase()}-simulated-report.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <article className="fv-card space-y-5 p-6 text-xs print:border-0 print:shadow-none">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-navy/10 pb-4">
        <div>
          <span className="font-mono text-[10px] font-bold uppercase text-coral-deep">
            {report.id} · {report.category}
          </span>
          <h2 className="mt-1 font-display text-2xl font-semibold text-navy">{report.name}</h2>
          <p className="mt-1 text-navy-muted">
            Window: {report.dateRangeSummary} · Region: {report.config.regionFilter} · Author:{' '}
            {report.createdBy}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <StatusBadge tone="powder">{report.status}</StatusBadge>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-navy/15 bg-frost px-3 py-1.5 font-semibold text-navy hover:bg-powder-soft"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-navy px-3 py-1.5 font-semibold text-frost hover:bg-navy-mid"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            Print Layout
          </button>
        </div>
      </div>

      <p className="rounded-xl border border-navy/10 bg-frost/75 p-3 text-navy">
        <strong>Demonstration Notes:</strong>{' '}
        {report.config.demonstrationNotes || 'No extra operator annotations provided.'}
      </p>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {includedMetrics.map((m) => (
          <div key={m.id} className="rounded-xl border border-navy/10 bg-frost/60 p-3.5">
            <span className="text-[11px] font-semibold text-navy-muted">{m.label}</span>
            <strong className="mt-1 block font-display text-xl font-bold text-navy">
              {m.displayValue}
            </strong>
            <span className="text-[10px] text-navy-muted">{m.denominatorDetail}</span>
          </div>
        ))}
      </div>

      <div className="text-[11px] text-navy-muted">
        Selected chart sections: {report.config.selectedChartIds.join(', ')}. Simulated frontend
        report preview only — no automated email scheduling active.
      </div>
    </article>
  );
}
