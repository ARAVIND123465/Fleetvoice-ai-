import { useMemo, useState } from 'react';
import {
  CalendarClock,
  Clock,
  FileWarning,
  PhoneCall,
  Plus,
  UserCheck,
  UserMinus,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth.store';
import { useDriversStore } from '@/stores/drivers.store';
import { useFleetStore } from '@/stores/fleet.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { calculateDocumentStatus } from '@/services/mockFleet.service';
import { calculateDriverKPIs } from '@/services/mockDriver.service';
import { VehicleKPICard } from '@/components/fleet/overview/VehicleKPICard';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageHeader } from '@/components/shared/PageHeader';
import { DriverCard } from '../management/DriverCard';
import { DriverFilters } from '../management/DriverFilters';
import { DriverTable, type DriverSortKey } from '../management/DriverTable';

export function DriverOverview(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const actorName = useAuthStore((s) => s.user.fullName);

  const allDrivers = useDriversStore((s) => s.drivers);
  const allDocs = useDriversStore((s) => s.documents);
  const allCheckIns = useDriversStore((s) => s.checkIns);
  const updateDriverAvailability = useDriversStore((s) => s.updateDriverAvailability);
  const archiveDriver = useDriversStore((s) => s.archiveDriver);

  const allVehicles = useFleetStore((s) => s.vehicles);

  const [search, setSearch] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState('All');
  const [languageFilter, setLanguageFilter] = useState('All');
  const [regionFilter, setRegionFilter] = useState('All Regions');
  const [licenseStatusFilter, setLicenseStatusFilter] = useState('All');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [sortKey, setSortKey] = useState<DriverSortKey>('driverCode');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);
  const pageSize = 6;

  const wsDrivers = useMemo(
    () => allDrivers.filter((d) => d.workspaceId === activeWorkspace.id && !d.archived),
    [allDrivers, activeWorkspace.id],
  );

  const vehicleRegById = useMemo(() => {
    const map: Record<string, string> = {};
    allVehicles.forEach((v) => {
      map[v.id] = v.registrationNumber;
    });
    return map;
  }, [allVehicles]);

  const kpis = useMemo(
    () => calculateDriverKPIs(wsDrivers, allDocs, allCheckIns),
    [wsDrivers, allDocs, allCheckIns],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = wsDrivers.filter((d) => {
      if (availabilityFilter !== 'All' && d.availability !== availabilityFilter) return false;
      if (languageFilter !== 'All' && d.preferredLanguage !== languageFilter) return false;
      if (regionFilter !== 'All Regions' && d.region !== regionFilter) return false;
      if (licenseStatusFilter !== 'All') {
        const st = calculateDocumentStatus(d.licenseExpiry);
        if (st !== licenseStatusFilter) return false;
      }
      if (q) {
        const vehReg = d.assignedVehicleId ? (vehicleRegById[d.assignedVehicleId] ?? '') : '';
        const haystack = [
          d.driverCode,
          d.fullName,
          d.homeDepot,
          d.demoLicenseNumber,
          d.currentShipmentId ?? '',
          vehReg,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      const cmp = String(a[sortKey]).localeCompare(String(b[sortKey]));
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [
    wsDrivers,
    availabilityFilter,
    languageFilter,
    regionFilter,
    licenseStatusFilter,
    search,
    vehicleRegById,
    sortKey,
    sortDir,
  ]);

  const paged = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page]);

  const handleSort = (key: DriverSortKey): void => {
    if (sortKey === key) setSortDir((p) => (p === 'asc' ? 'desc' : 'asc'));
    else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Driver Roster`}
        title="Drivers"
        description="Manage simulated driver profiles, spoken voice languages, availability windows, and check-in conversations. Uses demonstration identities only."
        badgeLabel="Simulated Driver Directory"
        badgeTone="powder"
        actions={
          <>
            <Link
              to="/app/drivers/availability"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3.5 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
              Availability
            </Link>
            <Link
              to="/app/drivers/check-ins"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3.5 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
              Voice Check-ins
            </Link>
            <Link
              to="/app/drivers/documents"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3.5 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <FileWarning className="h-3.5 w-3.5" aria-hidden="true" />
              Documents
            </Link>
            <Link to="/app/drivers/create" className="btn-primary gap-1.5 text-xs">
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Driver
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <VehicleKPICard
          label="Total drivers"
          value={kpis.totalDrivers}
          caption="Active workspace roster"
          icon={Users}
        />
        <VehicleKPICard
          label="Available drivers"
          value={kpis.availableDrivers}
          caption="Ready for vehicle pairing"
          icon={UserCheck}
          tone="success"
        />
        <VehicleKPICard
          label="Assigned drivers"
          value={kpis.assignedDrivers}
          caption="Currently paired with vehicles"
          icon={UserCheck}
          tone="navy"
        />
        <VehicleKPICard
          label="On-duty drivers"
          value={kpis.onDutyDrivers}
          caption="Active corridor shift state"
          icon={Clock}
          tone="navy"
        />
        <VehicleKPICard
          label="Off-duty drivers"
          value={kpis.offDutyDrivers}
          caption="Rest / between shifts"
          icon={UserMinus}
        />
        <VehicleKPICard
          label="Drivers on leave"
          value={kpis.onLeaveDrivers}
          caption="Scheduled leave windows"
          icon={CalendarClock}
        />
        <VehicleKPICard
          label="Pending check-ins"
          value={kpis.pendingCheckIns}
          caption="Follow-up or delayed check-ins"
          icon={PhoneCall}
          tone={kpis.pendingCheckIns > 0 ? 'coral' : 'default'}
        />
        <VehicleKPICard
          label="Expiring documents"
          value={kpis.expiringDocuments}
          caption="Expired or <=30d license metadata"
          icon={FileWarning}
          tone={kpis.expiringDocuments > 0 ? 'coral' : 'default'}
        />
      </div>

      <DriverFilters
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        availabilityFilter={availabilityFilter}
        onAvailabilityFilterChange={(val) => {
          setAvailabilityFilter(val);
          setPage(1);
        }}
        languageFilter={languageFilter}
        onLanguageFilterChange={(val) => {
          setLanguageFilter(val);
          setPage(1);
        }}
        regionFilter={regionFilter}
        onRegionFilterChange={(val) => {
          setRegionFilter(val);
          setPage(1);
        }}
        licenseStatusFilter={licenseStatusFilter}
        onLicenseStatusFilterChange={(val) => {
          setLicenseStatusFilter(val);
          setPage(1);
        }}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
      />

      {filtered.length === 0 ? (
        <EmptyState
          title="No matching drivers"
          description="Reset your filters or add a new demonstration driver profile."
          action={
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setAvailabilityFilter('All');
                setLanguageFilter('All');
                setRegionFilter('All Regions');
                setLicenseStatusFilter('All');
                setPage(1);
              }}
              className="btn-primary text-xs"
            >
              Reset Driver Filters
            </button>
          }
        />
      ) : viewMode === 'table' ? (
        <DriverTable
          drivers={paged}
          vehicleRegById={vehicleRegById}
          sortKey={sortKey}
          onSortChange={handleSort}
          page={page}
          pageSize={pageSize}
          totalCount={filtered.length}
          onPageChange={setPage}
          onChangeAvailability={(id, availability) =>
            updateDriverAvailability(id, availability, actorName)
          }
          onArchiveDriver={(id) => archiveDriver(id, actorName)}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {paged.map((d) => (
            <DriverCard
              key={d.id}
              driver={d}
              vehicleReg={d.assignedVehicleId ? vehicleRegById[d.assignedVehicleId] : undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
}
