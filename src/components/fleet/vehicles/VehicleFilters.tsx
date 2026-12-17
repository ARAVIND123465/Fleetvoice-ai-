import { LayoutGrid, Search, Table2 } from 'lucide-react';
import {
  FLEET_VEHICLE_STATUSES,
  FLEET_VEHICLE_TYPES,
  OPERATIONAL_REGIONS,
  OWNERSHIP_TYPES,
} from '@/data/fleet.mock';

interface VehicleFiltersProps {
  search: string;
  onSearchChange: (val: string) => void;
  typeFilter: string;
  onTypeFilterChange: (val: string) => void;
  statusFilter: string;
  onStatusFilterChange: (val: string) => void;
  regionFilter: string;
  onRegionFilterChange: (val: string) => void;
  ownershipFilter: string;
  onOwnershipFilterChange: (val: string) => void;
  viewMode: 'table' | 'grid';
  onViewModeChange: (mode: 'table' | 'grid') => void;
}

export function VehicleFilters({
  search,
  onSearchChange,
  typeFilter,
  onTypeFilterChange,
  statusFilter,
  onStatusFilterChange,
  regionFilter,
  onRegionFilterChange,
  ownershipFilter,
  onOwnershipFilterChange,
  viewMode,
  onViewModeChange,
}: VehicleFiltersProps): JSX.Element {
  return (
    <div className="fv-card space-y-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Search fleet vehicles"
            placeholder="Search registration number, vehicle name, depot or shipment..."
            className="h-10 w-full rounded-xl border border-navy/15 bg-frost/70 pl-9 pr-3 text-sm text-navy placeholder:text-navy-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral"
          />
        </div>

        <div
          className="inline-flex rounded-xl border border-navy/15 bg-frost p-1"
          role="group"
          aria-label="Switch fleet view layout"
        >
          <button
            type="button"
            onClick={() => onViewModeChange('table')}
            aria-pressed={viewMode === 'table'}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              viewMode === 'table' ? 'bg-navy text-frost' : 'text-navy-muted hover:text-navy'
            }`}
          >
            <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
            Table
          </button>
          <button
            type="button"
            onClick={() => onViewModeChange('grid')}
            aria-pressed={viewMode === 'grid'}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              viewMode === 'grid' ? 'bg-navy text-frost' : 'text-navy-muted hover:text-navy'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
            Grid
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        <label className="block text-xs font-medium text-navy-muted">
          <span className="mb-1 block">Vehicle Type</span>
          <select
            value={typeFilter}
            onChange={(e) => onTypeFilterChange(e.target.value)}
            aria-label="Filter by vehicle type"
            className="h-9 w-full rounded-xl border border-navy/15 bg-surface px-2.5 text-xs font-semibold text-navy"
          >
            <option value="All">All Vehicle Types</option>
            {FLEET_VEHICLE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-xs font-medium text-navy-muted">
          <span className="mb-1 block">Vehicle Status</span>
          <select
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value)}
            aria-label="Filter by vehicle status"
            className="h-9 w-full rounded-xl border border-navy/15 bg-surface px-2.5 text-xs font-semibold text-navy"
          >
            <option value="All">All Statuses</option>
            {FLEET_VEHICLE_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-xs font-medium text-navy-muted">
          <span className="mb-1 block">Operational Region</span>
          <select
            value={regionFilter}
            onChange={(e) => onRegionFilterChange(e.target.value)}
            aria-label="Filter by operational region"
            className="h-9 w-full rounded-xl border border-navy/15 bg-surface px-2.5 text-xs font-semibold text-navy"
          >
            {OPERATIONAL_REGIONS.map((reg) => (
              <option key={reg} value={reg}>
                {reg}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-xs font-medium text-navy-muted">
          <span className="mb-1 block">Ownership</span>
          <select
            value={ownershipFilter}
            onChange={(e) => onOwnershipFilterChange(e.target.value)}
            aria-label="Filter by ownership type"
            className="h-9 w-full rounded-xl border border-navy/15 bg-surface px-2.5 text-xs font-semibold text-navy"
          >
            <option value="All">All Ownership Types</option>
            {OWNERSHIP_TYPES.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </label>
      </div>
    </div>
  );
}
