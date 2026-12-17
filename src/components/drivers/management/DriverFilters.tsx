import { LayoutGrid, Search, Table2 } from 'lucide-react';
import { DRIVER_AVAILABILITY_STATUSES } from '@/data/drivers.mock';
import { OPERATIONAL_REGIONS } from '@/data/fleet.mock';

interface DriverFiltersProps {
  search: string;
  onSearchChange: (val: string) => void;
  availabilityFilter: string;
  onAvailabilityFilterChange: (val: string) => void;
  languageFilter: string;
  onLanguageFilterChange: (val: string) => void;
  regionFilter: string;
  onRegionFilterChange: (val: string) => void;
  licenseStatusFilter: string;
  onLicenseStatusFilterChange: (val: string) => void;
  viewMode: 'table' | 'grid';
  onViewModeChange: (mode: 'table' | 'grid') => void;
}

export function DriverFilters({
  search,
  onSearchChange,
  availabilityFilter,
  onAvailabilityFilterChange,
  languageFilter,
  onLanguageFilterChange,
  regionFilter,
  onRegionFilterChange,
  licenseStatusFilter,
  onLicenseStatusFilterChange,
  viewMode,
  onViewModeChange,
}: DriverFiltersProps): JSX.Element {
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
            aria-label="Search drivers"
            placeholder="Search driver ID, name, depot, license ID or shipment..."
            className="h-10 w-full rounded-xl border border-navy/15 bg-frost/70 pl-9 pr-3 text-sm text-navy placeholder:text-navy-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral"
          />
        </div>

        <div
          className="inline-flex rounded-xl border border-navy/15 bg-frost p-1"
          role="group"
          aria-label="Switch driver list layout"
        >
          <button
            type="button"
            onClick={() => onViewModeChange('table')}
            aria-pressed={viewMode === 'table'}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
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
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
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
          <span className="mb-1 block">Availability</span>
          <select
            value={availabilityFilter}
            onChange={(e) => onAvailabilityFilterChange(e.target.value)}
            aria-label="Filter drivers by availability"
            className="h-9 w-full rounded-xl border border-navy/15 bg-surface px-2.5 text-xs font-semibold text-navy"
          >
            <option value="All">All Statuses</option>
            {DRIVER_AVAILABILITY_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-xs font-medium text-navy-muted">
          <span className="mb-1 block">Preferred Language</span>
          <select
            value={languageFilter}
            onChange={(e) => onLanguageFilterChange(e.target.value)}
            aria-label="Filter drivers by language"
            className="h-9 w-full rounded-xl border border-navy/15 bg-surface px-2.5 text-xs font-semibold text-navy"
          >
            <option value="All">All Languages</option>
            <option value="English">English</option>
            <option value="Tamil">Tamil</option>
            <option value="Hindi">Hindi</option>
            <option value="Kannada">Kannada</option>
          </select>
        </label>

        <label className="block text-xs font-medium text-navy-muted">
          <span className="mb-1 block">Operational Region</span>
          <select
            value={regionFilter}
            onChange={(e) => onRegionFilterChange(e.target.value)}
            aria-label="Filter drivers by region"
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
          <span className="mb-1 block">License Status</span>
          <select
            value={licenseStatusFilter}
            onChange={(e) => onLicenseStatusFilterChange(e.target.value)}
            aria-label="Filter drivers by license expiry status"
            className="h-9 w-full rounded-xl border border-navy/15 bg-surface px-2.5 text-xs font-semibold text-navy"
          >
            <option value="All">All License Statuses</option>
            <option value="Valid">Valid</option>
            <option value="Expiring soon">Expiring soon</option>
            <option value="Expired">Expired</option>
          </select>
        </label>
      </div>
    </div>
  );
}
