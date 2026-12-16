import { useMemo, useState } from 'react';
import { ArrowUpDown, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ETA_RISK_LEVELS, SHIPMENT_STATUSES } from '@/data/shipments.mock';
import { useDashboardStore } from '@/stores/dashboard.store';
import type { ControlTowerShipment, EtaRiskLevel, ShipmentStatus } from '@/types/shipment.types';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { cn } from '@/lib/utils';
import { DashboardEmptyState } from './DashboardEmptyState';

type SortField = 'id' | 'customer' | 'status' | 'etaRisk';

interface ShipmentOverviewTableProps {
  workspaceId: string;
  onSelectShipment: (shipment: ControlTowerShipment) => void;
}

const PAGE_SIZE = 5;

export function ShipmentOverviewTable({
  workspaceId,
  onSelectShipment,
}: ShipmentOverviewTableProps): JSX.Element {
  const shipments = useDashboardStore((s) => s.shipments);
  const regionFilter = useDashboardStore((s) => s.regionFilter);
  const selectedShipmentId = useDashboardStore((s) => s.selectedShipmentId);

  const [query, setQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'All' | ShipmentStatus>('All');
  const [riskFilter, setRiskFilter] = useState<'All' | EtaRiskLevel>('All');
  const [sortField, setSortField] = useState<SortField>('id');
  const [sortAsc, setSortAsc] = useState<boolean>(true);
  const [page, setPage] = useState<number>(1);

  const filteredAndSorted = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = shipments.filter((shp) => {
      if (shp.workspaceId !== workspaceId) return false;
      if (regionFilter !== 'All Regions' && shp.region !== regionFilter) return false;
      if (statusFilter !== 'All' && shp.status !== statusFilter) return false;
      if (riskFilter !== 'All' && shp.etaRisk !== riskFilter) return false;
      if (!q) return true;
      return (
        shp.id.toLowerCase().includes(q) ||
        shp.customer.toLowerCase().includes(q) ||
        shp.origin.toLowerCase().includes(q) ||
        shp.destination.toLowerCase().includes(q) ||
        shp.driverName.toLowerCase().includes(q) ||
        shp.assignedVehicle.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      const valA = a[sortField].toLowerCase();
      const valB = b[sortField].toLowerCase();
      if (valA < valB) return sortAsc ? -1 : 1;
      if (valA > valB) return sortAsc ? 1 : -1;
      return 0;
    });
  }, [shipments, workspaceId, regionFilter, statusFilter, riskFilter, query, sortField, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filteredAndSorted.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const toggleSort = (field: SortField): void => {
    if (sortField === field) {
      setSortAsc((prev) => !prev);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
    setPage(1);
  };

  return (
    <section aria-label="Shipment intelligence table" className="fv-card space-y-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-xl font-semibold text-navy">Shipment Intelligence</h2>
            <StatusBadge tone="powder">{filteredAndSorted.length} Shipments</StatusBadge>
          </div>
          <p className="mt-1 text-xs text-navy-muted">
            Filterable corridor manifest with ETA risk assessment and simulated shipment drill-down.
          </p>
        </div>

        <Link
          to="/app/shipments"
          className="text-xs font-bold text-navy hover:text-coral-deep hover:underline"
        >
          Open Shipments →
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-[210px] flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-navy-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search shipments"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search ID, customer, vehicle, or driver…"
            className="min-h-[36px] w-full rounded-xl border border-navy/15 bg-frost/80 pl-8 pr-3 text-xs text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral"
          />
        </div>

        <select
          aria-label="Filter by shipment status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as 'All' | ShipmentStatus);
            setPage(1);
          }}
          className="min-h-[36px] rounded-xl border border-navy/15 bg-frost/80 px-3 text-xs font-semibold text-navy"
        >
          <option value="All">All Statuses</option>
          {SHIPMENT_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by ETA risk"
          value={riskFilter}
          onChange={(e) => {
            setRiskFilter(e.target.value as 'All' | EtaRiskLevel);
            setPage(1);
          }}
          className="min-h-[36px] rounded-xl border border-navy/15 bg-frost/80 px-3 text-xs font-semibold text-navy"
        >
          <option value="All">All ETA Risks</option>
          {ETA_RISK_LEVELS.map((r) => (
            <option key={r} value={r}>
              {r} Risk
            </option>
          ))}
        </select>
      </div>

      {pageItems.length === 0 ? (
        <DashboardEmptyState
          title="No simulated shipments found"
          description="Clear search or filter controls to inspect all workspace shipments."
          onResetFilters={() => {
            setQuery('');
            setStatusFilter('All');
            setRiskFilter('All');
            setPage(1);
          }}
        />
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl border border-navy/10">
            <table className="w-full min-w-[920px] border-collapse text-left text-xs">
              <thead className="bg-frost text-[11px] font-bold uppercase tracking-[0.06em] text-navy-muted">
                <tr>
                  <th className="px-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => toggleSort('id')}
                      className="inline-flex items-center gap-1 hover:text-navy"
                    >
                      Shipment ID <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => toggleSort('customer')}
                      className="inline-flex items-center gap-1 hover:text-navy"
                    >
                      Customer <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5">Origin</th>
                  <th className="px-3 py-2.5">Destination</th>
                  <th className="px-3 py-2.5">Assigned Vehicle</th>
                  <th className="px-3 py-2.5">Driver</th>
                  <th className="px-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => toggleSort('status')}
                      className="inline-flex items-center gap-1 hover:text-navy"
                    >
                      Status <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5">Expected Delivery</th>
                  <th className="px-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => toggleSort('etaRisk')}
                      className="inline-flex items-center gap-1 hover:text-navy"
                    >
                      ETA Risk <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5">Last Update</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy/10 bg-surface">
                {pageItems.map((shp) => (
                  <tr
                    key={shp.id}
                    onClick={() => onSelectShipment(shp)}
                    className={cn(
                      'cursor-pointer transition-colors hover:bg-powder-soft/35',
                      selectedShipmentId === shp.id && 'bg-powder-soft/50',
                    )}
                  >
                    <td className="px-3 py-2.5 font-mono font-bold text-navy">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectShipment(shp);
                        }}
                        className="underline-offset-2 hover:underline"
                      >
                        {shp.id}
                      </button>
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-navy">{shp.customer}</td>
                    <td className="px-3 py-2.5 text-navy-muted">{shp.origin}</td>
                    <td className="px-3 py-2.5 text-navy-muted">{shp.destination}</td>
                    <td className="px-3 py-2.5 font-mono text-navy">{shp.assignedVehicle}</td>
                    <td className="px-3 py-2.5 text-navy">{shp.driverName}</td>
                    <td className="px-3 py-2.5">
                      <StatusBadge
                        tone={
                          shp.status === 'Delayed' || shp.status === 'Cancelled'
                            ? 'coral'
                            : shp.status === 'Delivered'
                              ? 'success'
                              : 'powder'
                        }
                      >
                        {shp.status}
                      </StatusBadge>
                    </td>
                    <td className="px-3 py-2.5 text-navy">{shp.expectedDelivery}</td>
                    <td className="px-3 py-2.5">
                      <StatusBadge
                        tone={
                          shp.etaRisk === 'High'
                            ? 'coral'
                            : shp.etaRisk === 'Moderate'
                              ? 'navy'
                              : 'success'
                        }
                      >
                        {shp.etaRisk}
                      </StatusBadge>
                    </td>
                    <td className="px-3 py-2.5 text-navy-muted">{shp.lastUpdate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between gap-2 text-xs text-navy-muted">
            <span>
              Page {currentPage} of {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="min-h-[32px] rounded-lg border border-navy/15 bg-frost px-3 font-semibold text-navy disabled:opacity-45"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="min-h-[32px] rounded-lg border border-navy/15 bg-frost px-3 font-semibold text-navy disabled:opacity-45"
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
