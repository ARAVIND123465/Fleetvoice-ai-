import { Calendar, MapPin } from 'lucide-react';
import { OPERATIONAL_REGIONS } from '@/data/fleet.mock';
import { useDashboardStore } from '@/stores/dashboard.store';
import type { DateRangeFilter } from '@/types/dashboard.types';
import type { OperationalRegion } from '@/types/fleet.types';

const DATE_RANGES: ReadonlyArray<DateRangeFilter> = [
  'Today',
  'Yesterday',
  'Last 7 days',
  'Last 30 days',
  'Custom range',
];

export function DashboardFilters(): JSX.Element {
  const dateRange = useDashboardStore((s) => s.dateRange);
  const customStartDate = useDashboardStore((s) => s.customStartDate);
  const customEndDate = useDashboardStore((s) => s.customEndDate);
  const regionFilter = useDashboardStore((s) => s.regionFilter);
  const setDateRange = useDashboardStore((s) => s.setDateRange);
  const setCustomDateBounds = useDashboardStore((s) => s.setCustomDateBounds);
  const setRegionFilter = useDashboardStore((s) => s.setRegionFilter);

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-navy/10 bg-surface p-3">
      <div className="flex items-center gap-2">
        <Calendar className="h-4 w-4 shrink-0 text-navy-muted" aria-hidden="true" />
        <label htmlFor="ct-date-range" className="text-xs font-bold text-navy-muted">
          Date Range
        </label>
        <select
          id="ct-date-range"
          value={dateRange}
          onChange={(e) => setDateRange(e.target.value as DateRangeFilter)}
          className="min-h-[36px] rounded-xl border border-navy/15 bg-frost/80 px-3 text-xs font-semibold text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral"
        >
          {DATE_RANGES.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      </div>

      {dateRange === 'Custom range' ? (
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            aria-label="Custom start date"
            value={customStartDate}
            onChange={(e) => setCustomDateBounds(e.target.value, customEndDate)}
            className="min-h-[36px] rounded-xl border border-navy/15 bg-frost/80 px-2.5 text-xs text-navy"
          />
          <span className="text-xs text-navy-muted">to</span>
          <input
            type="date"
            aria-label="Custom end date"
            value={customEndDate}
            onChange={(e) => setCustomDateBounds(customStartDate, e.target.value)}
            className="min-h-[36px] rounded-xl border border-navy/15 bg-frost/80 px-2.5 text-xs text-navy"
          />
        </div>
      ) : null}

      <div className="flex items-center gap-2">
        <MapPin className="h-4 w-4 shrink-0 text-navy-muted" aria-hidden="true" />
        <label htmlFor="ct-region-filter" className="text-xs font-bold text-navy-muted">
          Operational Region
        </label>
        <select
          id="ct-region-filter"
          value={regionFilter}
          onChange={(e) => setRegionFilter(e.target.value as OperationalRegion)}
          className="min-h-[36px] rounded-xl border border-navy/15 bg-frost/80 px-3 text-xs font-semibold text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral"
        >
          {OPERATIONAL_REGIONS.map((region) => (
            <option key={region} value={region}>
              {region}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
