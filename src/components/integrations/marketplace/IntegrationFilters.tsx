import { INTEGRATION_CATEGORY_LIST } from '@/schemas/integration.schema';
import type { IntegrationAvailability, IntegrationCategory } from '@/types/integration.types';

export interface IntegrationFilterState {
  search: string;
  category: 'All' | IntegrationCategory;
  availability: 'All' | IntegrationAvailability;
  connectedOnly: boolean;
}

interface IntegrationFiltersProps {
  value: IntegrationFilterState;
  onChange: (next: IntegrationFilterState) => void;
}

export function IntegrationFilters({ value, onChange }: IntegrationFiltersProps): JSX.Element {
  return (
    <div className="fv-card grid grid-cols-1 gap-3 p-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
      <input
        type="search"
        aria-label="Search integrations marketplace"
        value={value.search}
        onChange={(e) => onChange({ ...value, search: e.target.value })}
        placeholder="Search TMS, GPS, SAP, Slack, Gemini, MCP..."
        className="rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
      />

      <select
        aria-label="Filter integrations by category"
        value={value.category}
        onChange={(e) =>
          onChange({ ...value, category: e.target.value as 'All' | IntegrationCategory })
        }
        className="rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 font-semibold text-navy"
      >
        <option value="All">All 14 Categories</option>
        {INTEGRATION_CATEGORY_LIST.map((cat) => (
          <option key={cat} value={cat}>
            {cat}
          </option>
        ))}
      </select>

      <select
        aria-label="Filter integrations by availability"
        value={value.availability}
        onChange={(e) =>
          onChange({ ...value, availability: e.target.value as 'All' | IntegrationAvailability })
        }
        className="rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 font-semibold text-navy"
      >
        <option value="All">All Availability Types</option>
        <option value="Simulated Ready">Simulated Ready</option>
        <option value="Planned Connector">Planned Connector</option>
        <option value="Custom Builder">Custom Builder</option>
      </select>

      <label className="flex items-center gap-2 rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 font-semibold text-navy">
        <input
          type="checkbox"
          checked={value.connectedOnly}
          onChange={(e) => onChange({ ...value, connectedOnly: e.target.checked })}
          className="accent-coral"
        />
        Show Connected Only
      </label>
    </div>
  );
}
