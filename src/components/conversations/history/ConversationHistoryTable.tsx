import { useState } from 'react';
import { ArrowUpDown, Columns } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { HistorySortField } from '@/hooks/useConversationFilters';
import type { VoiceCall } from '@/types/call.types';
import { EmptyState } from '@/components/shared/EmptyState';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { buttonVariants } from '@/components/ui/buttonVariants';
import { CallDurationTimer } from '@/components/conversations/live/CallDurationTimer';
import { CallStatusBadge } from '@/components/conversations/live/CallStatusBadge';
import { cn } from '@/lib/utils';

type OptionalColumnKey = 'direction' | 'purpose' | 'shipment' | 'incident' | 'date';

interface ConversationHistoryTableProps {
  calls: ReadonlyArray<VoiceCall>;
  page: number;
  pageSize?: number;
  onPageChange: (page: number) => void;
  onToggleSort: (field: HistorySortField) => void;
  onResetFilters: () => void;
}

export function ConversationHistoryTable({
  calls,
  page,
  pageSize = 6,
  onPageChange,
  onToggleSort,
  onResetFilters,
}: ConversationHistoryTableProps): JSX.Element {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showColumnMenu, setShowColumnMenu] = useState(false);
  const [visibleCols, setVisibleCols] = useState<Record<OptionalColumnKey, boolean>>({
    direction: true,
    purpose: true,
    shipment: true,
    incident: true,
    date: true,
  });

  const totalPages = Math.max(1, Math.ceil(calls.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageItems = calls.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const toggleRow = (id: string): void => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  };

  if (pageItems.length === 0) {
    return (
      <EmptyState
        title="No simulated conversations match filters"
        description="Reset filter criteria to inspect workspace conversation records."
        action={
          <button
            type="button"
            onClick={onResetFilters}
            className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
          >
            Reset Filters
          </button>
        }
      />
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-navy-muted">
          Showing {pageItems.length} of {calls.length} simulated record(s) ·{' '}
          <strong className="text-navy">{selectedIds.length} selected</strong>
        </span>

        <div className="relative">
          <button
            type="button"
            onClick={() => setShowColumnMenu((p) => !p)}
            className="inline-flex min-h-[32px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 font-semibold text-navy hover:bg-frost"
          >
            <Columns className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Columns</span>
          </button>
          {showColumnMenu ? (
            <div className="absolute right-0 top-[calc(100%+6px)] z-30 w-48 space-y-1.5 rounded-xl border border-navy/15 bg-surface p-3 shadow-xl">
              {(
                [
                  { key: 'direction' as const, label: 'Call Direction' },
                  { key: 'purpose' as const, label: 'Call Purpose' },
                  { key: 'shipment' as const, label: 'Related Shipment' },
                  { key: 'incident' as const, label: 'Related Incident' },
                  { key: 'date' as const, label: 'Call Date' },
                ] as const
              ).map((col) => (
                <label
                  key={col.key}
                  className="flex cursor-pointer items-center gap-2 text-xs text-navy"
                >
                  <input
                    type="checkbox"
                    checked={visibleCols[col.key]}
                    onChange={(e) =>
                      setVisibleCols((prev) => ({ ...prev, [col.key]: e.target.checked }))
                    }
                    className="h-3.5 w-3.5 accent-coral"
                  />
                  <span>{col.label}</span>
                </label>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      <div className="fv-card overflow-x-auto p-0">
        <table className="w-full min-w-[1060px] border-collapse text-left text-xs">
          <thead className="bg-frost text-[11px] font-bold uppercase tracking-[0.06em] text-navy-muted">
            <tr>
              <th className="px-3 py-3">
                <span className="sr-only">Select</span>
              </th>
              <th className="px-3 py-3">
                <button
                  type="button"
                  onClick={() => onToggleSort('id')}
                  className="inline-flex items-center gap-1 hover:text-navy"
                >
                  Conversation ID <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                </button>
              </th>
              <th className="px-3 py-3">
                <button
                  type="button"
                  onClick={() => onToggleSort('callerName')}
                  className="inline-flex items-center gap-1 hover:text-navy"
                >
                  Caller <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                </button>
              </th>
              <th className="px-3 py-3">Voice Agent</th>
              {visibleCols.direction ? <th className="px-3 py-3">Direction</th> : null}
              <th className="px-3 py-3">Language</th>
              {visibleCols.purpose ? <th className="px-3 py-3">Purpose</th> : null}
              <th className="px-3 py-3">
                <button
                  type="button"
                  onClick={() => onToggleSort('durationSec')}
                  className="inline-flex items-center gap-1 hover:text-navy"
                >
                  Duration <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                </button>
              </th>
              <th className="px-3 py-3">
                <button
                  type="button"
                  onClick={() => onToggleSort('status')}
                  className="inline-flex items-center gap-1 hover:text-navy"
                >
                  Status <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                </button>
              </th>
              <th className="px-3 py-3">Outcome</th>
              {visibleCols.shipment ? <th className="px-3 py-3">Shipment</th> : null}
              {visibleCols.incident ? <th className="px-3 py-3">Incident</th> : null}
              {visibleCols.date ? (
                <th className="px-3 py-3">
                  <button
                    type="button"
                    onClick={() => onToggleSort('callDateIso')}
                    className="inline-flex items-center gap-1 hover:text-navy"
                  >
                    Call Date <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                  </button>
                </th>
              ) : null}
              <th className="px-3 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-navy/10 bg-surface">
            {pageItems.map((call) => {
              const checked = selectedIds.includes(call.id);
              return (
                <tr key={call.id} className="hover:bg-powder-soft/30">
                  <td className="px-3 py-2.5">
                    <input
                      type="checkbox"
                      aria-label={`Select conversation ${call.id}`}
                      checked={checked}
                      onChange={() => toggleRow(call.id)}
                      className="h-3.5 w-3.5 accent-coral"
                    />
                  </td>
                  <td className="px-3 py-2.5 font-mono font-bold text-navy">{call.id}</td>
                  <td className="px-3 py-2.5 font-semibold text-navy">{call.callerName}</td>
                  <td className="px-3 py-2.5 text-navy-muted">{call.agentName}</td>
                  {visibleCols.direction ? (
                    <td className="px-3 py-2.5 text-navy">{call.direction}</td>
                  ) : null}
                  <td className="px-3 py-2.5 text-navy">{call.language}</td>
                  {visibleCols.purpose ? (
                    <td className="px-3 py-2.5 text-navy-muted">{call.purpose}</td>
                  ) : null}
                  <td className="px-3 py-2.5 text-navy">
                    <CallDurationTimer seconds={call.durationSec} />
                  </td>
                  <td className="px-3 py-2.5">
                    <CallStatusBadge status={call.status} />
                  </td>
                  <td className="px-3 py-2.5">
                    <StatusBadge
                      tone={
                        call.resolutionOutcome === 'Resolved by AI'
                          ? 'success'
                          : call.resolutionOutcome === 'Failed' ||
                              call.resolutionOutcome === 'Escalated'
                            ? 'coral'
                            : 'powder'
                      }
                    >
                      {call.resolutionOutcome}
                    </StatusBadge>
                  </td>
                  {visibleCols.shipment ? (
                    <td className="px-3 py-2.5 font-mono text-navy">{call.relatedShipmentId}</td>
                  ) : null}
                  {visibleCols.incident ? (
                    <td className="px-3 py-2.5 font-mono text-navy-muted">
                      {call.relatedIncidentId ?? '—'}
                    </td>
                  ) : null}
                  {visibleCols.date ? (
                    <td className="px-3 py-2.5 text-navy-muted">{call.metadata.callDateIso}</td>
                  ) : null}
                  <td className="px-3 py-2.5 text-right">
                    <Link
                      to={`/app/conversations/${call.id}`}
                      className="font-bold text-navy hover:text-coral-deep hover:underline"
                    >
                      Review →
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-xs text-navy-muted">
        <span>
          Page {currentPage} of {totalPages}
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => onPageChange(Math.max(1, currentPage - 1))}
            className="min-h-[34px] rounded-xl border border-navy/15 bg-surface px-3 font-semibold text-navy disabled:opacity-45"
          >
            Previous
          </button>
          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
            className="min-h-[34px] rounded-xl border border-navy/15 bg-surface px-3 font-semibold text-navy disabled:opacity-45"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
