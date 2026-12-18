import type { WorkflowCategory, WorkflowStatus } from '@/types/workflow.types';

export interface WorkflowFilterValues {
  search: string;
  category: 'All' | WorkflowCategory;
  status: 'All' | WorkflowStatus;
  sortBy: 'modified' | 'executions' | 'name';
}

const CATEGORIES: ReadonlyArray<'All' | WorkflowCategory> = [
  'All',
  'Breakdown Recovery',
  'Shipment Delay',
  'Driver Check-In',
  'Warehouse Coordination',
  'Customer ETA',
  'Delivery Confirmation',
  'Cargo & Damage',
  'Compliance & Maintenance',
  'Approval & Escalation',
  'Custom',
];

const STATUSES: ReadonlyArray<'All' | WorkflowStatus> = [
  'All',
  'Published',
  'Draft',
  'Paused',
  'Archived',
];

interface WorkflowFiltersProps {
  filters: WorkflowFilterValues;
  onChange: (patch: Partial<WorkflowFilterValues>) => void;
  onReset: () => void;
}

export function WorkflowFilters({ filters, onChange, onReset }: WorkflowFiltersProps): JSX.Element {
  return (
    <div className="fv-card grid grid-cols-1 gap-2.5 p-4 text-xs sm:grid-cols-2 lg:grid-cols-5">
      <input
        type="search"
        value={filters.search}
        onChange={(e) => onChange({ search: e.target.value })}
        aria-label="Search workflows"
        placeholder="Search ID, workflow name, voice agent..."
        className="min-h-[36px] rounded-xl border border-navy/15 bg-frost/60 px-3 text-navy outline-none focus-visible:border-coral sm:col-span-2 lg:col-span-2"
      />

      <select
        value={filters.category}
        onChange={(e) => onChange({ category: e.target.value as WorkflowFilterValues['category'] })}
        aria-label="Filter workflows by category"
        className="min-h-[36px] rounded-xl border border-navy/15 bg-frost/60 px-2.5 font-semibold text-navy"
      >
        {CATEGORIES.map((c) => (
          <option key={c} value={c}>
            {c === 'All' ? 'All Categories' : c}
          </option>
        ))}
      </select>

      <select
        value={filters.status}
        onChange={(e) => onChange({ status: e.target.value as WorkflowFilterValues['status'] })}
        aria-label="Filter workflows by status"
        className="min-h-[36px] rounded-xl border border-navy/15 bg-frost/60 px-2.5 font-semibold text-navy"
      >
        {STATUSES.map((s) => (
          <option key={s} value={s}>
            {s === 'All' ? 'All Statuses' : s}
          </option>
        ))}
      </select>

      <div className="flex gap-1.5">
        <select
          value={filters.sortBy}
          onChange={(e) => onChange({ sortBy: e.target.value as WorkflowFilterValues['sortBy'] })}
          aria-label="Sort workflows"
          className="min-h-[36px] flex-1 rounded-xl border border-navy/15 bg-frost/60 px-2.5 font-semibold text-navy"
        >
          <option value="modified">Sort: Last Modified</option>
          <option value="executions">Sort: Executions</option>
          <option value="name">Sort: Name</option>
        </select>
        <button
          type="button"
          onClick={onReset}
          className="min-h-[36px] rounded-xl border border-navy/15 bg-surface px-3 font-semibold text-navy hover:bg-powder-soft"
        >
          Reset
        </button>
      </div>
    </div>
  );
}
