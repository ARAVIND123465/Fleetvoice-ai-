import { useMemo, useState } from 'react';
import { Columns3, Download, Eye } from 'lucide-react';
import { Link } from 'react-router-dom';
import { exportAuditEventsToSanitizedCsv } from '@/services/audit.service';
import type { AuditEvent } from '@/types/audit.types';
import { AuditOutcomeBadge } from './AuditOutcomeBadge';
import { AuditSeverityBadge } from './AuditSeverityBadge';

export function AuditEventTable({
  events,
  canExport,
}: {
  events: ReadonlyArray<AuditEvent>;
  canExport: boolean;
}): JSX.Element {
  const [sortAsc, setSortAsc] = useState(false);
  const [page, setPage] = useState(1);
  const [showCorrelationCol, setShowCorrelationCol] = useState(true);

  const sorted = useMemo(
    () =>
      [...events].sort((a, b) =>
        sortAsc
          ? a.eventTimestampIso.localeCompare(b.eventTimestampIso)
          : b.eventTimestampIso.localeCompare(a.eventTimestampIso),
      ),
    [events, sortAsc],
  );

  const pageSize = 10;
  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const visible = sorted.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleExport = () => {
    const csv = exportAuditEventsToSanitizedCsv(sorted);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'fleetvoice-demo-audit-logs.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-navy-muted">
          Showing {visible.length} of {events.length} append-only simulated audit events
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowCorrelationCol((v) => !v)}
            className="inline-flex items-center gap-1 rounded-xl border border-navy/15 bg-surface px-3 py-1.5 font-semibold text-navy hover:bg-powder-soft"
          >
            <Columns3 className="h-3.5 w-3.5" aria-hidden="true" />
            {showCorrelationCol ? 'Hide Correlation Col' : 'Show Correlation Col'}
          </button>

          <button
            type="button"
            onClick={() => setSortAsc((s) => !s)}
            className="rounded-xl border border-navy/15 bg-surface px-3 py-1.5 font-semibold text-navy hover:bg-powder-soft"
          >
            Sort: {sortAsc ? 'Oldest First' : 'Newest First'}
          </button>

          {canExport ? (
            <button
              type="button"
              onClick={handleExport}
              className="btn-primary inline-flex items-center gap-1.5 text-xs"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export Audit CSV (Sanitized)
            </button>
          ) : null}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="fv-card p-6 text-center text-navy-muted">
          No simulated audit events match the active filters in this workspace.
        </div>
      ) : (
        <div className="fv-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1060px] border-collapse text-left">
              <thead>
                <tr className="border-b border-navy/10 bg-frost/75 text-[11px] uppercase tracking-wider text-navy-muted">
                  <th className="px-4 py-3 font-semibold">Timestamp &amp; ID</th>
                  <th className="px-4 py-3 font-semibold">Actor</th>
                  <th className="px-4 py-3 font-semibold">Action &amp; Module</th>
                  <th className="px-4 py-3 font-semibold">Target Resource</th>
                  {showCorrelationCol ? (
                    <th className="px-4 py-3 font-semibold">Correlation ID</th>
                  ) : null}
                  <th className="px-4 py-3 font-semibold">Outcome</th>
                  <th className="px-4 py-3 font-semibold">Severity</th>
                  <th className="px-4 py-3 text-right font-semibold">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy/10">
                {visible.map((ev) => (
                  <tr key={ev.id} className="hover:bg-frost/50">
                    <td className="px-4 py-3">
                      <strong className="block font-mono text-navy">{ev.id}</strong>
                      <span className="text-[11px] text-navy-muted">{ev.eventTimestampLabel}</span>
                    </td>
                    <td className="px-4 py-3">
                      <strong className="block text-navy">{ev.actorDisplayName}</strong>
                      <span className="text-[11px] text-navy-muted">
                        {ev.actorType} · {ev.actorRole}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <code className="rounded bg-navy/10 px-1.5 py-0.5 font-mono text-[11px] text-navy">
                        {ev.actionType}
                      </code>
                      <span className="mt-0.5 block text-[11px] text-navy-muted">
                        {ev.eventCategory} · {ev.moduleLabel}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-navy-muted">
                      <strong className="block text-navy">
                        {ev.targetEntityType}: {ev.targetEntityId}
                      </strong>
                      <span className="block max-w-[260px] truncate">{ev.updatedValueSummary}</span>
                    </td>
                    {showCorrelationCol ? (
                      <td className="px-4 py-3 font-mono text-[11px] text-navy">
                        {ev.correlationId}
                      </td>
                    ) : null}
                    <td className="px-4 py-3">
                      <AuditOutcomeBadge outcome={ev.outcome} />
                    </td>
                    <td className="px-4 py-3">
                      <AuditSeverityBadge severity={ev.severity} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        to={`/app/audit-logs/${ev.id}`}
                        className="inline-flex items-center gap-1 font-semibold text-coral-deep hover:underline"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        Inspect
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {pageCount > 1 ? (
        <div className="flex items-center justify-end gap-2">
          <span className="text-navy-muted">
            Page {safePage} of {pageCount}
          </span>
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="rounded-lg border border-navy/15 bg-surface px-2.5 py-1 disabled:opacity-40"
          >
            Prev
          </button>
          <button
            type="button"
            disabled={safePage >= pageCount}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-lg border border-navy/15 bg-surface px-2.5 py-1 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      ) : null}
    </div>
  );
}
