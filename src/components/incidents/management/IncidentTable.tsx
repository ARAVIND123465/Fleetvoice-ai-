import { useMemo, useState } from 'react';
import { ArrowUpDown, Columns, Download, Eye, GitBranch } from 'lucide-react';
import { Link } from 'react-router-dom';
import { calculateSLAStatus, exportIncidentsToCsv } from '@/services/mockIncident.service';
import type { Incident, SLAPolicy } from '@/types/incident.types';
import { EmptyState } from '@/components/shared/EmptyState';
import { SLACountdown } from '../timeline/SLACountdown';
import { IncidentSeverityBadge } from './IncidentSeverityBadge';
import { IncidentStatusBadge } from './IncidentStatusBadge';

interface IncidentTableProps {
  incidents: ReadonlyArray<Incident>;
  policies: ReadonlyArray<SLAPolicy>;
}

const OPTIONAL_COLUMNS = ['driver', 'source', 'updated'] as const;
type OptionalColKey = (typeof OPTIONAL_COLUMNS)[number];

export function IncidentTable({ incidents, policies }: IncidentTableProps): JSX.Element {
  const [sortBy, setSortBy] = useState<'severity' | 'newest' | 'status'>('severity');
  const [page, setPage] = useState(1);
  const [visibleCols, setVisibleCols] = useState<Record<OptionalColKey, boolean>>({
    driver: true,
    source: true,
    updated: true,
  });
  const [csvNotice, setCsvNotice] = useState<string | null>(null);
  const pageSize = 8;

  const sorted = useMemo(() => {
    const rank = { Critical: 0, High: 1, Medium: 2, Low: 3, Informational: 4 };
    return [...incidents].sort((a, b) => {
      if (sortBy === 'newest') return a.reportedMinutesAgo - b.reportedMinutesAgo;
      if (sortBy === 'status') return a.status.localeCompare(b.status);
      return rank[a.severity] - rank[b.severity];
    });
  }, [incidents, sortBy]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = sorted.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleExportCsv = () => {
    const csvContent = exportIncidentsToCsv(sorted);
    setCsvNotice(
      `Prepared formula-safe demonstration CSV (${sorted.length} records, ${csvContent.length} bytes).`,
    );
  };

  if (incidents.length === 0) {
    return (
      <EmptyState
        title="No incidents match filters"
        description="Reset search, category, severity, status, or operator filters to view workspace incidents."
      />
    );
  }

  return (
    <div className="space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              setSortBy((prev) =>
                prev === 'severity' ? 'newest' : prev === 'newest' ? 'status' : 'severity',
              )
            }
            className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-navy/15 bg-surface px-2.5 font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
            Sort: {sortBy}
          </button>

          <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-navy/10 bg-surface px-2 py-1">
            <Columns className="h-3 w-3 text-navy-muted" aria-hidden="true" />
            {OPTIONAL_COLUMNS.map((col) => (
              <button
                key={col}
                type="button"
                aria-pressed={visibleCols[col]}
                onClick={() => setVisibleCols((prev) => ({ ...prev, [col]: !prev[col] }))}
                className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                  visibleCols[col] ? 'bg-navy text-frost' : 'bg-frost text-navy-muted'
                }`}
              >
                {col}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-navy/15 bg-surface px-3 font-semibold text-navy hover:bg-powder-soft"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Export CSV ({sorted.length})
        </button>
      </div>

      {csvNotice ? (
        <div
          role="status"
          className="rounded-xl border border-success/25 bg-success-soft px-3 py-2 font-semibold text-success"
        >
          {csvNotice}
        </div>
      ) : null}

      <div className="fv-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1020px] border-collapse text-left">
            <thead>
              <tr className="border-b border-navy/10 bg-frost/80 text-[11px] font-bold uppercase text-navy-muted">
                <th className="px-3.5 py-3">Incident</th>
                <th className="px-3.5 py-3">Category &amp; Severity</th>
                <th className="px-3.5 py-3">Status &amp; SLA</th>
                <th className="px-3.5 py-3">Linked Fleet / Shipment</th>
                {visibleCols.driver ? <th className="px-3.5 py-3">Driver</th> : null}
                <th className="px-3.5 py-3">Operator</th>
                {visibleCols.source ? <th className="px-3.5 py-3">Source</th> : null}
                {visibleCols.updated ? <th className="px-3.5 py-3">Updated</th> : null}
                <th className="px-3.5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10">
              {paged.map((inc) => {
                const sla = calculateSLAStatus(inc, policies);
                return (
                  <tr key={inc.id} className="hover:bg-frost/50">
                    <td className="px-3.5 py-3">
                      <Link
                        to={`/app/incidents/${inc.id}`}
                        className="font-mono font-bold text-navy hover:text-coral-deep hover:underline"
                      >
                        {inc.id}
                      </Link>
                      <div className="max-w-[230px] font-semibold text-navy">{inc.title}</div>
                      <div className="text-[11px] text-navy-muted">{inc.reportedLocation}</div>
                    </td>
                    <td className="px-3.5 py-3">
                      <div className="mb-1 font-semibold text-navy">{inc.category}</div>
                      <IncidentSeverityBadge severity={inc.severity} />
                    </td>
                    <td className="px-3.5 py-3">
                      <div className="mb-1">
                        <IncidentStatusBadge status={inc.status} />
                      </div>
                      <SLACountdown sla={sla} compact />
                    </td>
                    <td className="px-3.5 py-3 font-mono text-[11px]">
                      <div className="font-semibold text-navy">{inc.shipmentId ?? 'Unlinked'}</div>
                      <div className="text-navy-muted">{inc.vehicleReg ?? 'No vehicle'}</div>
                    </td>
                    {visibleCols.driver ? (
                      <td className="px-3.5 py-3 text-navy">{inc.driverName ?? 'Unassigned'}</td>
                    ) : null}
                    <td className="px-3.5 py-3 font-semibold text-navy">{inc.assignedOperator}</td>
                    {visibleCols.source ? (
                      <td className="px-3.5 py-3 text-navy-muted">{inc.source}</td>
                    ) : null}
                    {visibleCols.updated ? (
                      <td className="px-3.5 py-3 text-navy-muted">{inc.lastUpdatedTimestamp}</td>
                    ) : null}
                    <td className="px-3.5 py-3 text-right">
                      <div className="flex justify-end gap-1.5">
                        <Link
                          to={`/app/incidents/${inc.id}`}
                          aria-label={`Inspect incident ${inc.id}`}
                          className="inline-flex h-8 items-center gap-1 rounded-lg bg-navy px-2.5 font-semibold text-frost hover:bg-navy-mid"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          Open
                        </Link>
                        <Link
                          to={`/app/incidents/${inc.id}/recovery`}
                          aria-label={`Plan recovery for ${inc.id}`}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-navy/15 bg-frost px-2.5 font-semibold text-navy hover:bg-powder-soft"
                        >
                          <GitBranch className="h-3.5 w-3.5" aria-hidden="true" />
                          Recovery
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {totalPages > 1 ? (
        <div className="flex items-center justify-between gap-2 text-navy-muted">
          <span>
            Showing {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, sorted.length)}{' '}
            of {sorted.length}
          </span>
          <div className="flex gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-navy/15 bg-surface px-2.5 py-1 font-semibold text-navy disabled:opacity-45"
            >
              Prev
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-lg border border-navy/15 bg-surface px-2.5 py-1 font-semibold text-navy disabled:opacity-45"
            >
              Next
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
