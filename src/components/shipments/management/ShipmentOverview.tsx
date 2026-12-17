import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clock,
  Download,
  Navigation,
  Package,
  Plus,
  ShieldAlert,
  Upload,
  XCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth.store';
import { useCustomersStore } from '@/stores/customers.store';
import { useShipmentsStore } from '@/stores/shipments.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { calculateShipmentKPIs, exportShipmentsToCsv } from '@/services/mockShipment.service';
import { REFERENCE_TODAY_ISO } from '@/services/mockFleet.service';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageHeader } from '@/components/shared/PageHeader';
import { ShipmentFilters, type ShipmentColumnKey } from './ShipmentFilters';
import { ShipmentKPICard } from './ShipmentKPICard';
import { ShipmentTable, type ShipmentSortKey } from './ShipmentTable';

export function ShipmentOverview(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const actorName = useAuthStore((s) => s.user.fullName);
  const allShipments = useShipmentsStore((s) => s.shipments);
  const transitionShipmentStatus = useShipmentsStore((s) => s.transitionShipmentStatus);
  const allCustomers = useCustomersStore((s) => s.customers);

  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('All');
  const [customerFilter, setCustomerFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [regionFilter, setRegionFilter] = useState('All Regions');
  const [riskFilter, setRiskFilter] = useState('All');
  const [sortKey, setSortKey] = useState<ShipmentSortKey>('id');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);
  const pageSize = 6;

  const [visibleColumns, setVisibleColumns] = useState<Record<ShipmentColumnKey, boolean>>({
    category: true,
    corridor: true,
    vehicleDriver: true,
    schedule: true,
    eta: true,
    etaRisk: true,
    updated: true,
  });

  const wsShipments = useMemo(
    () => allShipments.filter((s) => s.workspaceId === activeWorkspace.id),
    [allShipments, activeWorkspace.id],
  );
  const wsCustomers = useMemo(
    () =>
      allCustomers.filter((c) => c.workspaceId === activeWorkspace.id && c.status !== 'Archived'),
    [allCustomers, activeWorkspace.id],
  );

  const kpis = useMemo(() => calculateShipmentKPIs(wsShipments), [wsShipments]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = wsShipments.filter((s) => {
      if (dateFilter === 'Today' && s.pickupDate !== REFERENCE_TODAY_ISO) return false;
      if (dateFilter === 'Upcoming' && s.pickupDate <= REFERENCE_TODAY_ISO) return false;
      if (customerFilter !== 'All' && s.customerId !== customerFilter) return false;
      if (statusFilter !== 'All' && s.status !== statusFilter) return false;
      if (regionFilter !== 'All Regions' && s.region !== regionFilter) return false;
      if (riskFilter !== 'All' && s.eta.riskLevel !== riskFilter) return false;
      if (q) {
        const hay = [
          s.id,
          s.customerName,
          s.origin,
          s.destination,
          s.assignedVehicleReg ?? '',
          s.assignedDriverName ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      const cmp = String(a[sortKey]).localeCompare(String(b[sortKey]));
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [
    wsShipments,
    dateFilter,
    customerFilter,
    statusFilter,
    regionFilter,
    riskFilter,
    search,
    sortKey,
    sortDir,
  ]);

  const paged = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page]);

  const handleExportCsv = (): void => {
    const csv = exportShipmentsToCsv(filtered);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `fleetvoice-${activeWorkspace.workspaceSlug}-shipments-demo.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Order & Fulfillment Operations`}
        title="Shipments"
        description="Coordinate simulated shipments, trips, ETAs, proof-of-delivery logs, and Voice AI exceptions across your operational regions."
        badgeLabel="Simulated Shipments"
        badgeTone="powder"
        actions={
          <>
            <Link
              to="/app/trips"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3.5 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              Trips
            </Link>
            <Link
              to="/app/shipments/analytics"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3.5 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
              Analytics
            </Link>
            <Link
              to="/app/shipments/import"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3.5 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              Bulk Import
            </Link>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3.5 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export CSV
            </button>
            <Link to="/app/shipments/create" className="btn-primary gap-1.5 text-xs">
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Create Shipment
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        <ShipmentKPICard
          label="Total shipments"
          value={kpis.totalShipments}
          caption="Workspace demonstration orders"
          icon={Package}
        />
        <ShipmentKPICard
          label="Scheduled & Active"
          value={`${kpis.scheduledShipments} / ${kpis.activeShipments}`}
          caption="Scheduled vs live operational legs"
          icon={Clock}
          tone="navy"
        />
        <ShipmentKPICard
          label="In transit"
          value={kpis.inTransitShipments}
          caption="Actively moving on corridor"
          icon={Navigation}
          tone="navy"
        />
        <ShipmentKPICard
          label="Delivered shipments"
          value={kpis.deliveredShipments}
          caption="Confirmed POD records"
          icon={CheckCircle2}
          tone="success"
        />
        <ShipmentKPICard
          label="Delayed / Failed"
          value={`${kpis.delayedShipments} / ${kpis.failedDeliveries}`}
          caption="Requiring ETA coordination"
          icon={XCircle}
          tone={kpis.delayedShipments + kpis.failedDeliveries > 0 ? 'coral' : 'default'}
        />
        <ShipmentKPICard
          label="On-time rate & Attention"
          value={`${kpis.onTimeRatePct}% · ${kpis.requiringAttention} flagged`}
          caption="Simulated SLA & pending approvals"
          icon={AlertTriangle}
          tone={kpis.requiringAttention > 0 ? 'coral' : 'success'}
        />
      </div>

      <ShipmentFilters
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        dateFilter={dateFilter}
        onDateFilterChange={(val) => {
          setDateFilter(val);
          setPage(1);
        }}
        customerFilter={customerFilter}
        onCustomerFilterChange={(val) => {
          setCustomerFilter(val);
          setPage(1);
        }}
        statusFilter={statusFilter}
        onStatusFilterChange={(val) => {
          setStatusFilter(val);
          setPage(1);
        }}
        regionFilter={regionFilter}
        onRegionFilterChange={(val) => {
          setRegionFilter(val);
          setPage(1);
        }}
        riskFilter={riskFilter}
        onRiskFilterChange={(val) => {
          setRiskFilter(val);
          setPage(1);
        }}
        customers={wsCustomers}
        visibleColumns={visibleColumns}
        onToggleColumn={(col) => setVisibleColumns((prev) => ({ ...prev, [col]: !prev[col] }))}
      />

      {filtered.length === 0 ? (
        <EmptyState
          title="No matching shipments"
          description="Clear search filters or create a new simulated shipment order."
          action={
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setDateFilter('All');
                setCustomerFilter('All');
                setStatusFilter('All');
                setRegionFilter('All Regions');
                setRiskFilter('All');
                setPage(1);
              }}
              className="btn-primary text-xs"
            >
              Reset Shipment Filters
            </button>
          }
        />
      ) : (
        <ShipmentTable
          shipments={paged}
          visibleColumns={visibleColumns}
          sortKey={sortKey}
          onSortChange={(key) => {
            if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
            else {
              setSortKey(key);
              setSortDir('asc');
            }
          }}
          page={page}
          pageSize={pageSize}
          totalCount={filtered.length}
          onPageChange={setPage}
          onCancelShipment={(id) =>
            transitionShipmentStatus({
              shipmentId: id,
              nextStatus: 'Cancelled',
              actor: actorName,
              note: 'Cancelled in Shipment Management confirmation dialog.',
            })
          }
          onTransitionStatus={(id, status) =>
            transitionShipmentStatus({ shipmentId: id, nextStatus: status, actor: actorName })
          }
        />
      )}

      <div className="flex items-center gap-2 rounded-2xl border border-navy/15 bg-powder-soft/45 px-4 py-2.5 text-xs text-navy">
        <ShieldAlert className="h-4 w-4 text-coral-deep" aria-hidden="true" />
        <span>
          Simulation Notice: Shipments, ETAs, and carrier assignments are demonstration models only;
          zero external TMS bookings or customer alerts are dispatched.
        </span>
      </div>
    </div>
  );
}
