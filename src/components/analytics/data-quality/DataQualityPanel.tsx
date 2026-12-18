import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { DataQualityIssue } from '@/types/analytics.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function DataQualityPanel({
  issues,
  excludedCount,
}: {
  issues: ReadonlyArray<DataQualityIssue>;
  excludedCount: number;
}): JSX.Element {
  return (
    <section className="fv-card space-y-4 p-5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy/10 pb-3">
        <div>
          <h3 className="font-display text-base font-semibold text-navy">
            Analytics Data Quality &amp; Metric Limitations Monitor
          </h3>
          <p className="text-[11px] text-navy-muted">
            Missing or invalid timestamps, stale GPS pings, and unverified records are excluded
            cleanly — missing values are never fabricated.
          </p>
        </div>
        <StatusBadge tone={issues.length === 0 ? 'success' : 'coral'}>
          {issues.length} Issue(s) · {excludedCount} Record(s) Excluded
        </StatusBadge>
      </div>

      {issues.length === 0 ? (
        <div className="flex items-center gap-2 rounded-xl border border-success/25 bg-success-soft p-3 font-semibold text-success">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          All workspace shipments, calls, locations, and incidents passed schema &amp; timestamp
          validation.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-navy/10 bg-frost/75 text-[11px] uppercase tracking-wider text-navy-muted">
                <th className="px-3 py-2.5 font-semibold">Issue</th>
                <th className="px-3 py-2.5 font-semibold">Entity</th>
                <th className="px-3 py-2.5 font-semibold">Category</th>
                <th className="px-3 py-2.5 font-semibold">Severity</th>
                <th className="px-3 py-2.5 font-semibold">Metric Limitation</th>
                <th className="px-3 py-2.5 font-semibold">Suggested Review</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10">
              {issues.map((issue) => (
                <tr key={issue.id} className="hover:bg-frost/45">
                  <td className="px-3 py-2.5 font-semibold text-navy">
                    <AlertTriangle
                      className="mr-1.5 inline h-3.5 w-3.5 text-coral-deep"
                      aria-hidden="true"
                    />
                    {issue.issueTitle}
                  </td>
                  <td className="px-3 py-2.5 font-mono text-navy">
                    {issue.affectedEntityType} · {issue.affectedEntityId}
                  </td>
                  <td className="px-3 py-2.5 text-navy">{issue.category}</td>
                  <td className="px-3 py-2.5">
                    <StatusBadge
                      tone={
                        issue.severity === 'Critical'
                          ? 'coral'
                          : issue.severity === 'Warning'
                            ? 'powder'
                            : 'success'
                      }
                    >
                      {issue.severity}
                    </StatusBadge>
                  </td>
                  <td className="px-3 py-2.5 text-navy-muted">{issue.metricImpactNote}</td>
                  <td className="px-3 py-2.5 text-navy">{issue.suggestedReviewAction}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
