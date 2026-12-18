import { useMemo, useState } from 'react';
import { ArrowLeft, Edit3 } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useAnalyticsMetrics } from '@/hooks/useAnalyticsMetrics';
import { useReportsStore } from '@/stores/reports.store';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { ReportBuilder } from '@/components/analytics/reports/ReportBuilder';
import { ReportPreview } from '@/components/analytics/reports/ReportPreview';

export default function ReportDetailPage(): JSX.Element {
  const { reportId } = useParams<{ reportId: string }>();
  const { activeWorkspace, summary } = useAnalyticsMetrics();
  const reports = useReportsStore((s) => s.reports);
  const updateReport = useReportsStore((s) => s.updateReport);

  const [editing, setEditing] = useState(false);

  const report = useMemo(
    () => reports.find((r) => r.id === reportId && r.workspaceId === activeWorkspace.id) ?? null,
    [reports, reportId, activeWorkspace.id],
  );
  const metricsList = useMemo(() => Object.values(summary.metrics), [summary.metrics]);

  if (!report) {
    return (
      <PageContainer>
        <EmptyState
          title="Saved report not found"
          description="Select or create a report configuration inside the active workspace."
          action={
            <Link to="/app/analytics/reports" className="btn-primary text-xs">
              Back to Reports
            </Link>
          }
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer className="max-w-[1320px] space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Link
          to="/app/analytics/reports"
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          All Reports
        </Link>

        <button
          type="button"
          onClick={() => setEditing((e) => !e)}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-navy px-3 text-xs font-semibold text-frost hover:bg-navy-mid"
        >
          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
          {editing ? 'View Report Preview' : 'Edit Report Configuration'}
        </button>
      </div>

      {editing ? (
        <ReportBuilder
          initialConfig={report.config}
          metricsSnapshot={metricsList}
          onSaveReport={(vals) => {
            updateReport(report.id, vals);
            setEditing(false);
          }}
        />
      ) : (
        <ReportPreview report={report} metrics={metricsList} />
      )}
    </PageContainer>
  );
}
