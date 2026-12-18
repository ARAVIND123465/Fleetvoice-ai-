import { useMemo, useState } from 'react';
import { Archive, Copy, Eye, Trash2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAnalyticsMetrics } from '@/hooks/useAnalyticsMetrics';
import { useAuthStore } from '@/stores/auth.store';
import { useReportsStore } from '@/stores/reports.store';
import { PageContainer } from '@/components/shared/PageContainer';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { AnalyticsHeader } from '@/components/analytics/dashboard/AnalyticsHeader';
import { ReportBuilder } from '@/components/analytics/reports/ReportBuilder';

export default function ReportsPage(): JSX.Element {
  const navigate = useNavigate();
  const { activeWorkspace, summary } = useAnalyticsMetrics();
  const actorName = useAuthStore((s) => s.user.fullName);

  const allReports = useReportsStore((s) => s.reports);
  const createReport = useReportsStore((s) => s.createReport);
  const duplicateReport = useReportsStore((s) => s.duplicateReport);
  const archiveReport = useReportsStore((s) => s.archiveReport);
  const deleteDraftReport = useReportsStore((s) => s.deleteDraftReport);

  const [banner, setBanner] = useState<string | null>(null);

  const wsReports = useMemo(
    () => allReports.filter((r) => r.workspaceId === activeWorkspace.id),
    [allReports, activeWorkspace.id],
  );
  const metricsList = useMemo(() => Object.values(summary.metrics), [summary.metrics]);

  return (
    <PageContainer className="max-w-[1440px] space-y-6">
      <AnalyticsHeader
        organizationName={activeWorkspace.organizationName}
        title="Operational Report Builder & Saved Reports"
        description="Configure non-sensitive custom metrics, filter scopes, CSV exports with formula sanitization, and print-friendly layouts."
        activePath="/app/analytics/reports"
      />

      {banner ? (
        <div
          role="status"
          className="rounded-2xl border border-powder-deep/35 bg-powder-soft/45 px-4 py-3 text-xs font-semibold text-navy"
        >
          {banner}
        </div>
      ) : null}

      <ReportBuilder
        metricsSnapshot={metricsList}
        onSaveReport={(vals, asDraft) => {
          const created = createReport(activeWorkspace.id, vals, actorName, asDraft);
          setBanner(`Saved report configuration "${created.name}" (${created.id}).`);
          navigate(`/app/analytics/reports/${created.id}`);
        }}
      />

      <section className="fv-card overflow-hidden text-xs">
        <div className="border-b border-navy/10 bg-frost/60 px-5 py-3">
          <strong className="font-display text-base font-semibold text-navy">
            Saved Workspace Report Directory ({wsReports.length})
          </strong>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-navy/10 bg-frost/75 text-[11px] uppercase tracking-wider text-navy-muted">
                <th className="px-4 py-3 font-semibold">Report ID</th>
                <th className="px-4 py-3 font-semibold">Name &amp; Category</th>
                <th className="px-4 py-3 font-semibold">Date Scope</th>
                <th className="px-4 py-3 font-semibold">Author &amp; Modified</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10">
              {wsReports.map((r) => (
                <tr key={r.id} className="hover:bg-frost/50">
                  <td className="px-4 py-3 font-mono font-bold text-navy">{r.id}</td>
                  <td className="px-4 py-3">
                    <Link
                      to={`/app/analytics/reports/${r.id}`}
                      className="font-semibold text-navy hover:text-coral-deep"
                    >
                      {r.name}
                    </Link>
                    <span className="block text-[11px] text-navy-muted">{r.category}</span>
                  </td>
                  <td className="px-4 py-3 text-navy">{r.dateRangeSummary}</td>
                  <td className="px-4 py-3 text-navy-muted">
                    {r.createdBy} · {r.lastModifiedAt}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge
                      tone={
                        r.status === 'Saved Preview'
                          ? 'success'
                          : r.status === 'Draft'
                            ? 'powder'
                            : 'coral'
                      }
                    >
                      {r.status}
                    </StatusBadge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <Link
                        to={`/app/analytics/reports/${r.id}`}
                        className="rounded-lg border border-navy/15 bg-frost px-2.5 py-1 font-semibold text-navy hover:bg-powder-soft"
                      >
                        <Eye className="mr-1 inline h-3 w-3" aria-hidden="true" />
                        View
                      </Link>
                      <button
                        type="button"
                        aria-label={`Duplicate ${r.name}`}
                        onClick={() => {
                          const copy = duplicateReport(r.id, actorName);
                          if (copy) setBanner(`Duplicated "${copy.name}".`);
                        }}
                        className="rounded-lg border border-navy/15 bg-surface px-2 py-1 text-navy hover:bg-powder-soft"
                      >
                        <Copy className="h-3 w-3" aria-hidden="true" />
                      </button>
                      {r.status !== 'Archived' ? (
                        <button
                          type="button"
                          aria-label={`Archive ${r.name}`}
                          onClick={() => {
                            archiveReport(r.id);
                            setBanner(`Archived report ${r.id}.`);
                          }}
                          className="rounded-lg border border-navy/15 bg-surface px-2 py-1 text-navy hover:bg-powder-soft"
                        >
                          <Archive className="h-3 w-3" aria-hidden="true" />
                        </button>
                      ) : null}
                      {r.status === 'Draft' ? (
                        <button
                          type="button"
                          aria-label={`Delete draft ${r.name}`}
                          onClick={() => {
                            const res = deleteDraftReport(r.id);
                            setBanner(
                              res.ok ? `Deleted draft report ${r.id}.` : (res.error ?? 'Error'),
                            );
                          }}
                          className="rounded-lg border border-coral-deep/30 bg-coral-soft/50 px-2 py-1 text-coral-ink"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </PageContainer>
  );
}
