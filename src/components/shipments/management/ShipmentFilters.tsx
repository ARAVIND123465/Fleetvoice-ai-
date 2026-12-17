import { Columns3, Search } from 'lucide-react';
import { OPERATIONAL_REGIONS } from '@/data/fleet.mock';
import { REGISTRY_SHIPMENT_STATUSES } from '@/data/shipments.mock';
import type { Customer } from '@/types/customer.types';

export type ShipmentColumnKey =
  'category' | 'corridor' | 'vehicleDriver' | 'schedule' | 'eta' | 'etaRisk' | 'updated';

interface ShipmentFiltersProps {
  search: string;
  onSearchChange: (val: string) => void;
  dateFilter: string;
  onDateFilterChange: (val: string) => void;
  customerFilter: string;
  onCustomerFilterChange: (val: string) => void;
  statusFilter: string;
  onStatusFilterChange: (val: string) => void;
  regionFilter: string;
  onRegionFilterChange: (val: string) => void;
  riskFilter: string;
  onRiskFilterChange: (val: string) => void;
  customers: ReadonlyArray<Customer>;
  visibleColumns: Readonly<Record<ShipmentColumnKey, boolean>>;
  onToggleColumn: (col: ShipmentColumnKey) => void;
}

const COLUMN_LABELS: Readonly<Record<ShipmentColumnKey, string>> = {
  category: 'Type',
  corridor: 'Origin & Dest',
  vehicleDriver: 'Vehicle & Driver',
  schedule: 'Pickup / Plan',
  eta: 'Current ETA',
  etaRisk: 'ETA Risk',
  updated: 'Updated',
};

export function ShipmentFilters({
  search,
  onSearchChange,
  dateFilter,
  onDateFilterChange,
  customerFilter,
  onCustomerFilterChange,
  statusFilter,
  onStatusFilterChange,
  regionFilter,
  onRegionFilterChange,
  riskFilter,
  onRiskFilterChange,
  customers,
  visibleColumns,
  onToggleColumn,
}: ShipmentFiltersProps): JSX.Element {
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
            aria-label="Search shipments"
            placeholder="Search shipment ID, customer, vehicle, driver, or city..."
            className="h-10 w-full rounded-xl border border-navy/15 bg-frost/70 pl-9 pr-3 text-sm text-navy placeholder:text-navy-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="inline-flex items-center gap-1 font-bold text-navy-muted">
            <Columns3 className="h-3.5 w-3.5" aria-hidden="true" />
            Columns:
          </span>
          {(Object.keys(COLUMN_LABELS) as ShipmentColumnKey[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => onToggleColumn(key)}
              aria-pressed={visibleColumns[key]}
              className={`rounded-lg px-2 py-1 font-semibold ${
                visibleColumns[key]
                  ? 'bg-powder-soft text-navy'
                  : 'border border-navy/15 bg-frost text-navy-muted'
              }`}
            >
              {COLUMN_LABELS[key]}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
        <label className="block text-xs font-medium text-navy-muted">
          <span className="mb-1 block">Pickup Date</span>
          <select
            value={dateFilter}
            onChange={(e) => onDateFilterChange(e.target.value)}
            aria-label="Filter shipments by date range"
            className="h-9 w-full rounded-xl border border-navy/15 bg-surface px-2.5 text-xs font-semibold text-navy"
          >
            <option value="All">All Dates</option>
            <option value="Today">Today (2026-12-16)</option>
            <option value="Upcoming">Upcoming (&gt; 2026-12-16)</option>
          </select>
        </label>

        <label className="block text-xs font-medium text-navy-muted">
          <span className="mb-1 block">Customer</span>
          <select
            value={customerFilter}
            onChange={(e) => onCustomerFilterChange(e.target.value)}
            aria-label="Filter shipments by customer"
            className="h-9 w-full rounded-xl border border-navy/15 bg-surface px-2.5 text-xs font-semibold text-navy"
          >
            <option value="All">All Customers</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.companyName}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-xs font-medium text-navy-muted">
          <span className="mb-1 block">Status</span>
          <select
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value)}
            aria-label="Filter shipments by status"
            className="h-9 w-full rounded-xl border border-navy/15 bg-surface px-2.5 text-xs font-semibold text-navy"
          >
            <option value="All">All Statuses</option>
            {REGISTRY_SHIPMENT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-xs font-medium text-navy-muted">
          <span className="mb-1 block">Region</span>
          <select
            value={regionFilter}
            onChange={(e) => onRegionFilterChange(e.target.value)}
            aria-label="Filter shipments by operational region"
            className="h-9 w-full rounded-xl border border-navy/15 bg-surface px-2.5 text-xs font-semibold text-navy"
          >
            {OPERATIONAL_REGIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-xs font-medium text-navy-muted">
          <span className="mb-1 block">ETA Risk</span>
          <select
            value={riskFilter}
            onChange={(e) => onRiskFilterChange(e.target.value)}
            aria-label="Filter shipments by ETA risk"
            className="h-9 w-full rounded-xl border border-navy/15 bg-surface px-2.5 text-xs font-semibold text-navy"
          >
            <option value="All">All Risk Levels</option>
            <option value="On track">On track</option>
            <option value="At risk">At risk</option>
            <option value="Delayed">Delayed</option>
            <option value="Unknown">Unknown</option>
          </select>
        </label>
      </div>
    </div>
  );
}
