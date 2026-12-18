import { OPERATIONAL_REGIONS } from '@/data/fleet.mock';
import {
  EXTENDED_INCIDENT_CATEGORIES,
  EXTENDED_INCIDENT_SEVERITIES,
  INCIDENT_LIFECYCLE_STATUSES,
} from '@/data/incidents.mock';
import type { WorkspaceRegion } from '@/types/fleet.types';
import type {
  ExtendedIncidentCategory,
  ExtendedIncidentSeverity,
  IncidentLifecycleStatus,
} from '@/types/incident.types';

export interface IncidentFilterValues {
  search: string;
  category: 'All' | ExtendedIncidentCategory;
  severity: 'All' | ExtendedIncidentSeverity;
  status: 'All' | IncidentLifecycleStatus;
  operator: string;
  region: 'All Regions' | Exclude<WorkspaceRegion, 'All Regions'>;
}

interface IncidentFiltersProps {
  filters: IncidentFilterValues;
  operators: ReadonlyArray<string>;
  onChange: (patch: Partial<IncidentFilterValues>) => void;
  onReset: () => void;
}

export function IncidentFilters({
  filters,
  operators,
  onChange,
  onReset,
}: IncidentFiltersProps): JSX.Element {
  return (
    <div className="fv-card grid grid-cols-1 gap-2.5 p-4 text-xs sm:grid-cols-2 lg:grid-cols-6">
      <input
        type="search"
        value={filters.search}
        onChange={(e) => onChange({ search: e.target.value })}
        aria-label="Search incidents"
        placeholder="ID, title, shipment, vehicle, location..."
        className="min-h-[36px] rounded-xl border border-navy/15 bg-frost/60 px-3 text-navy outline-none focus-visible:border-coral sm:col-span-2 lg:col-span-1"
      />

      <select
        value={filters.category}
        onChange={(e) => onChange({ category: e.target.value as IncidentFilterValues['category'] })}
        aria-label="Filter incidents by category"
        className="min-h-[36px] rounded-xl border border-navy/15 bg-frost/60 px-2.5 font-semibold text-navy"
      >
        <option value="All">All Categories</option>
        {EXTENDED_INCIDENT_CATEGORIES.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </select>

      <select
        value={filters.severity}
        onChange={(e) => onChange({ severity: e.target.value as IncidentFilterValues['severity'] })}
        aria-label="Filter incidents by severity"
        className="min-h-[36px] rounded-xl border border-navy/15 bg-frost/60 px-2.5 font-semibold text-navy"
      >
        <option value="All">All Severities</option>
        {EXTENDED_INCIDENT_SEVERITIES.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>

      <select
        value={filters.status}
        onChange={(e) => onChange({ status: e.target.value as IncidentFilterValues['status'] })}
        aria-label="Filter incidents by lifecycle status"
        className="min-h-[36px] rounded-xl border border-navy/15 bg-frost/60 px-2.5 font-semibold text-navy"
      >
        <option value="All">All Statuses</option>
        {INCIDENT_LIFECYCLE_STATUSES.map((st) => (
          <option key={st} value={st}>
            {st}
          </option>
        ))}
      </select>

      <select
        value={filters.operator}
        onChange={(e) => onChange({ operator: e.target.value })}
        aria-label="Filter incidents by assigned operator"
        className="min-h-[36px] rounded-xl border border-navy/15 bg-frost/60 px-2.5 font-semibold text-navy"
      >
        <option value="All">All Operators</option>
        {operators.map((op) => (
          <option key={op} value={op}>
            {op}
          </option>
        ))}
      </select>

      <div className="flex gap-1.5">
        <select
          value={filters.region}
          onChange={(e) => onChange({ region: e.target.value as IncidentFilterValues['region'] })}
          aria-label="Filter incidents by operational region"
          className="min-h-[36px] flex-1 rounded-xl border border-navy/15 bg-frost/60 px-2.5 font-semibold text-navy"
        >
          {OPERATIONAL_REGIONS.map((reg) => (
            <option key={reg} value={reg}>
              {reg}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={onReset}
          className="min-h-[36px] rounded-xl border border-navy/15 bg-surface px-2.5 font-semibold text-navy hover:bg-powder-soft"
        >
          Reset
        </button>
      </div>
    </div>
  );
}
