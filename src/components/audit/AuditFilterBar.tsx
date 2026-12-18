import type {
  AuditEventCategory,
  AuditEventOutcome,
  AuditFilterPreset,
  AuditSeverity,
} from '@/types/audit.types';

const CATEGORIES: ReadonlyArray<AuditEventCategory> = [
  'Authentication',
  'Organization Administration',
  'Fleet Operations',
  'Shipment Operations',
  'Voice AI',
  'Incident Management',
  'Workflow Automation',
  'Knowledge Base',
  'Integrations',
  'Billing',
  'Approvals',
  'Security',
  'Data Access',
];

export function AuditFilterBar({
  search,
  onSearchChange,
  category,
  onCategoryChange,
  outcome,
  onOutcomeChange,
  severity,
  onSeverityChange,
  presets,
  onApplyPreset,
  onSavePreset,
  onReset,
}: {
  search: string;
  onSearchChange: (val: string) => void;
  category: 'All' | AuditEventCategory;
  onCategoryChange: (val: 'All' | AuditEventCategory) => void;
  outcome: 'All' | AuditEventOutcome;
  onOutcomeChange: (val: 'All' | AuditEventOutcome) => void;
  severity: 'All' | AuditSeverity;
  onSeverityChange: (val: 'All' | AuditSeverity) => void;
  presets: ReadonlyArray<AuditFilterPreset>;
  onApplyPreset: (preset: AuditFilterPreset) => void;
  onSavePreset: () => void;
  onReset: () => void;
}): JSX.Element {
  return (
    <div className="fv-card space-y-3 p-4 text-xs">
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        <input
          type="search"
          aria-label="Search audit events"
          placeholder="Search actor, resource ID, action, correlation ID..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
        />

        <select
          aria-label="Filter audit events by category"
          value={category}
          onChange={(e) => onCategoryChange(e.target.value as 'All' | AuditEventCategory)}
          className="rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 font-semibold text-navy"
        >
          <option value="All">All Event Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter audit events by outcome"
          value={outcome}
          onChange={(e) => onOutcomeChange(e.target.value as 'All' | AuditEventOutcome)}
          className="rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 font-semibold text-navy"
        >
          <option value="All">All Outcomes</option>
          {(['Succeeded', 'Failed', 'Denied', 'Pending', 'Cancelled', 'Simulated'] as const).map(
            (o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ),
          )}
        </select>

        <select
          aria-label="Filter audit events by severity"
          value={severity}
          onChange={(e) => onSeverityChange(e.target.value as 'All' | AuditSeverity)}
          className="rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 font-semibold text-navy"
        >
          <option value="All">All Severities</option>
          {(['Critical', 'High', 'Medium', 'Low', 'Info'] as const).map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-navy/10 pt-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-semibold text-navy-muted">Saved Presets:</span>
          {presets.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onApplyPreset(p)}
              className="rounded-lg border border-navy/15 bg-surface px-2.5 py-1 text-[11px] font-semibold text-navy hover:bg-powder-soft"
            >
              {p.name}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onSavePreset}
            className="rounded-lg border border-navy/15 bg-surface px-2.5 py-1 font-semibold text-navy hover:bg-powder-soft"
          >
            Save Current Preset
          </button>
          <button
            type="button"
            onClick={onReset}
            className="rounded-lg border border-navy/15 bg-frost px-2.5 py-1 font-semibold text-navy-muted hover:text-navy"
          >
            Reset Filters
          </button>
        </div>
      </div>
    </div>
  );
}
