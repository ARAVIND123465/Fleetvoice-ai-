import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Download,
  FileText,
  Gauge,
  Navigation,
  Plus,
  Truck,
  UserCheck,
  UserMinus,
  Wrench,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth.store';
import { useDriversStore } from '@/stores/drivers.store';
import { useFleetStore } from '@/stores/fleet.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { calculateFleetKPIs, exportVehiclesToCsv } from '@/services/mockFleet.service';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageHeader } from '@/components/shared/PageHeader';
import { VehicleCard } from '../vehicles/VehicleCard';
import { VehicleFilters } from '../vehicles/VehicleFilters';
import { VehicleTable, type VehicleSortKey } from '../vehicles/VehicleTable';
import { VehicleKPICard } from './VehicleKPICard';

export function FleetOverview(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const actorName = useAuthStore((s) => s.user.fullName);
  const allVehicles = useFleetStore((s) => s.vehicles);
  const archiveVehicle = useFleetStore((s) => s.archiveVehicle);
  const allDrivers = useDriversStore((s) => s.drivers);

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [regionFilter, setRegionFilter] = useState('All Regions');
  const [ownershipFilter, setOwnershipFilter] = useState('All');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [sortKey, setSortKey] = useState<VehicleSortKey>('registrationNumber');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);
  const pageSize = 6;

  const workspaceVehicles = useMemo(
    () => allVehicles.filter((v) => v.workspaceId === activeWorkspace.id && !v.archived),
    [allVehicles, activeWorkspace.id],
  );

  const driverNameById = useMemo(() => {
    const map: Record<string, string> = {};
    allDrivers.forEach((d) => {
      map[d.id] = d.fullName;
    });
    return map;
  }, [allDrivers]);

  const kpis = useMemo(() => calculateFleetKPIs(workspaceVehicles), [workspaceVehicles]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = workspaceVehicles.filter((v) => {
      if (typeFilter !== 'All' && v.vehicleType !== typeFilter) return false;
      if (statusFilter !== 'All' && v.status !== statusFilter) return false;
      if (regionFilter !== 'All Regions' && v.region !== regionFilter) return false;
      if (ownershipFilter !== 'All' && v.ownershipType !== ownershipFilter) return false;
      if (q) {
        const driverName = v.assignedDriverId ? (driverNameById[v.assignedDriverId] ?? '') : '';
        const haystack = [
          v.registrationNumber,
          v.displayName,
          v.homeDepot,
          v.currentLocation,
          v.currentShipmentId ?? '',
          driverName,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      const aVal = a[sortKey];
      const bVal = b[sortKey];
      const cmp =
        typeof aVal === 'number' && typeof bVal === 'number'
          ? aVal - bVal
          : String(aVal).localeCompare(String(bVal));
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [
    workspaceVehicles,
    typeFilter,
    statusFilter,
    regionFilter,
    ownershipFilter,
    search,
    driverNameById,
    sortKey,
    sortDir,
  ]);

  const paged = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page]);

  const handleSort = (key: VehicleSortKey): void => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const handleExportCsv = (): void => {
    const csv = exportVehiclesToCsv(filtered, driverNameById);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `fleetvoice-${activeWorkspace.workspaceSlug}-vehicles-demo.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Fleet Operations`}
        title="Fleet and Vehicles"
        description="Manage simulated fleet units, assignments, maintenance status, and document expiry dates across your active workspace."
        badgeLabel="Simulated Fleet Registry"
        badgeTone="powder"
        actions={
          <>
            <Link
              to="/app/fleet/assignments"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3.5 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Assignments
            </Link>
            <Link
              to="/app/fleet/maintenance"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3.5 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
              Maintenance
            </Link>
            <Link
              to="/app/fleet/documents"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3.5 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              Documents
            </Link>
            <Link
              to="/app/fleet/analytics"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3.5 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
              Analytics
            </Link>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3.5 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export CSV
            </button>
            <Link to="/app/fleet/create" className="btn-primary gap-1.5 text-xs">
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Vehicle
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <VehicleKPICard
          label="Total vehicles"
          value={kpis.totalVehicles}
          caption="Registered units in workspace"
          icon={Truck}
        />
        <VehicleKPICard
          label="Active vehicles"
          value={kpis.activeVehicles}
          caption="Non-inactive corridor fleet"
          icon={CheckCircle2}
          tone="success"
        />
        <VehicleKPICard
          label="Available vehicles"
          value={kpis.availableVehicles}
          caption="Ready for simulated assignment"
          icon={UserCheck}
          tone="success"
        />
        <VehicleKPICard
          label="In transit"
          value={kpis.inTransitVehicles}
          caption="Units on active corridor legs"
          icon={Navigation}
          tone="navy"
        />
        <VehicleKPICard
          label="Under maintenance"
          value={kpis.underMaintenanceVehicles}
          caption="Workshop service in progress"
          icon={Wrench}
          tone={kpis.underMaintenanceVehicles > 0 ? 'coral' : 'default'}
        />
        <VehicleKPICard
          label="Breakdowns reported"
          value={kpis.breakdownVehicles}
          caption="Awaiting recovery clearance"
          icon={AlertTriangle}
          tone={kpis.breakdownVehicles > 0 ? 'coral' : 'default'}
        />
        <VehicleKPICard
          label="Unassigned vehicles"
          value={kpis.unassignedVehicles}
          caption="Units without active driver"
          icon={UserMinus}
        />
        <VehicleKPICard
          label="Fleet utilization"
          value={`${kpis.utilizationPct}%`}
          caption="Simulated deployed / active ratio"
          icon={Gauge}
          tone="navy"
        />
      </div>

      <VehicleFilters
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        typeFilter={typeFilter}
        onTypeFilterChange={(val) => {
          setTypeFilter(val);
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
        ownershipFilter={ownershipFilter}
        onOwnershipFilterChange={(val) => {
          setOwnershipFilter(val);
          setPage(1);
        }}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
      />

      {filtered.length === 0 ? (
        <EmptyState
          title="No matching fleet vehicles"
          description="Try clearing a filter or register a new simulated vehicle in this workspace."
          action={
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setTypeFilter('All');
                setStatusFilter('All');
                setRegionFilter('All Regions');
                setOwnershipFilter('All');
                setPage(1);
              }}
              className="btn-primary text-xs"
            >
              Reset Fleet Filters
            </button>
          }
        />
      ) : viewMode === 'table' ? (
        <VehicleTable
          vehicles={paged}
          driverNameById={driverNameById}
          sortKey={sortKey}
          sortDir={sortDir}
          onSortChange={handleSort}
          page={page}
          pageSize={pageSize}
          totalCount={filtered.length}
          onPageChange={setPage}
          onArchiveVehicle={(id) => archiveVehicle(id, actorName)}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {paged.map((v) => (
            <VehicleCard
              key={v.id}
              vehicle={v}
              driverName={v.assignedDriverId ? driverNameById[v.assignedDriverId] : undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
}
