import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { FLEET_VEHICLE_TYPES, OPERATIONAL_REGIONS } from '@/data/fleet.mock';
import { EXTENDED_INCIDENT_CATEGORIES } from '@/data/incidents.mock';
import { SHIPMENT_CATEGORIES } from '@/data/shipments.mock';
import { COMPARISON_PRESETS, DATE_RANGE_PRESETS } from '@/schemas/analytics.schema';
import { useCustomersStore } from '@/stores/customers.store';
import { useVoiceAgentsStore } from '@/stores/voiceAgents.store';
import type {
  AnalyticsDateRangePreset,
  AnalyticsFilter,
  ComparisonPeriodPreset,
} from '@/types/analytics.types';
import type { VehicleType, WorkspaceRegion } from '@/types/fleet.types';
import type { ExtendedIncidentCategory } from '@/types/incident.types';
import type { ShipmentCategory } from '@/types/shipment.types';

interface AnalyticsFilterBarProps {
  filter: AnalyticsFilter;
  onUpdateFilter: (patch: Partial<AnalyticsFilter>) => void;
  onUpdateDateRange: (patch: Partial<AnalyticsFilter['dateRange']>) => void;
  onReset: () => void;
}

export function AnalyticsFilterBar({
  filter,
  onUpdateFilter,
  onUpdateDateRange,
  onReset,
}: AnalyticsFilterBarProps): JSX.Element {
  const allCustomers = useCustomersStore((s) => s.customers);
  const allWarehouses = useCustomersStore((s) => s.warehouses);
  const allAgents = useVoiceAgentsStore((s) => s.agents);

  const wsCustomers = allCustomers.filter((c) => c.workspaceId === filter.workspaceId);
  const wsWarehouses = allWarehouses.filter((w) => w.workspaceId === filter.workspaceId);
  const wsAgents = allAgents.filter((a) => a.workspaceId === filter.workspaceId);

  return (
    <section aria-label="Global analytics filters" className="fv-card space-y-3 p-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy/10 pb-2.5">
        <div className="flex items-center gap-2 font-semibold text-navy">
          <SlidersHorizontal className="h-3.5 w-3.5 text-coral-deep" aria-hidden="true" />
          <span>Global Analytics Filters &amp; Comparison Period</span>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1 rounded-lg border border-navy/15 bg-frost px-2.5 py-1 text-[11px] font-semibold text-navy hover:bg-powder-soft"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          Reset Filters
        </button>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
        <label className="space-y-1 font-semibold text-navy">
          <span className="text-[11px] text-navy-muted">Date Range</span>
          <select
            aria-label="Analytics date range"
            value={filter.dateRange.preset}
            onChange={(e) =>
              onUpdateDateRange({ preset: e.target.value as AnalyticsDateRangePreset })
            }
            className="w-full rounded-xl border border-navy/15 bg-frost/75 px-2.5 py-2 text-navy"
          >
            {DATE_RANGE_PRESETS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span className="text-[11px] text-navy-muted">Comparison Period</span>
          <select
            aria-label="Analytics comparison period"
            value={filter.dateRange.comparisonPreset}
            onChange={(e) =>
              onUpdateDateRange({ comparisonPreset: e.target.value as ComparisonPeriodPreset })
            }
            className="w-full rounded-xl border border-navy/15 bg-frost/75 px-2.5 py-2 text-navy"
          >
            {COMPARISON_PRESETS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span className="text-[11px] text-navy-muted">Operational Region</span>
          <select
            aria-label="Filter analytics by region"
            value={filter.region}
            onChange={(e) =>
              onUpdateFilter({ region: e.target.value as 'All Regions' | WorkspaceRegion })
            }
            className="w-full rounded-xl border border-navy/15 bg-frost/75 px-2.5 py-2 text-navy"
          >
            {OPERATIONAL_REGIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span className="text-[11px] text-navy-muted">Vehicle Category</span>
          <select
            aria-label="Filter analytics by vehicle category"
            value={filter.vehicleCategory}
            onChange={(e) =>
              onUpdateFilter({ vehicleCategory: e.target.value as 'All' | VehicleType })
            }
            className="w-full rounded-xl border border-navy/15 bg-frost/75 px-2.5 py-2 text-navy"
          >
            <option value="All">All Vehicle Types</option>
            {FLEET_VEHICLE_TYPES.map((vt) => (
              <option key={vt} value={vt}>
                {vt}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span className="text-[11px] text-navy-muted">Shipment Category</span>
          <select
            aria-label="Filter analytics by shipment category"
            value={filter.shipmentCategory}
            onChange={(e) =>
              onUpdateFilter({ shipmentCategory: e.target.value as 'All' | ShipmentCategory })
            }
            className="w-full rounded-xl border border-navy/15 bg-frost/75 px-2.5 py-2 text-navy"
          >
            <option value="All">All Shipment Types</option>
            {SHIPMENT_CATEGORIES.map((sc) => (
              <option key={sc} value={sc}>
                {sc}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span className="text-[11px] text-navy-muted">Customer</span>
          <select
            aria-label="Filter analytics by customer"
            value={filter.customerId}
            onChange={(e) => onUpdateFilter({ customerId: e.target.value })}
            className="w-full rounded-xl border border-navy/15 bg-frost/75 px-2.5 py-2 text-navy"
          >
            <option value="All">All Customers</option>
            {wsCustomers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.companyName}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span className="text-[11px] text-navy-muted">Warehouse / Depot</span>
          <select
            aria-label="Filter analytics by warehouse"
            value={filter.warehouseId}
            onChange={(e) => onUpdateFilter({ warehouseId: e.target.value })}
            className="w-full rounded-xl border border-navy/15 bg-frost/75 px-2.5 py-2 text-navy"
          >
            <option value="All">All Warehouses</option>
            {wsWarehouses.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span className="text-[11px] text-navy-muted">Voice Agent</span>
          <select
            aria-label="Filter analytics by voice agent"
            value={filter.voiceAgentId}
            onChange={(e) => onUpdateFilter({ voiceAgentId: e.target.value })}
            className="w-full rounded-xl border border-navy/15 bg-frost/75 px-2.5 py-2 text-navy"
          >
            <option value="All">All Voice Agents</option>
            {wsAgents.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy lg:col-span-2">
          <span className="text-[11px] text-navy-muted">Incident Category</span>
          <select
            aria-label="Filter analytics by incident category"
            value={filter.incidentCategory}
            onChange={(e) =>
              onUpdateFilter({
                incidentCategory: e.target.value as 'All' | ExtendedIncidentCategory,
              })
            }
            className="w-full rounded-xl border border-navy/15 bg-frost/75 px-2.5 py-2 text-navy"
          >
            <option value="All">All Incident Categories</option>
            {EXTENDED_INCIDENT_CATEGORIES.map((ic) => (
              <option key={ic} value={ic}>
                {ic}
              </option>
            ))}
          </select>
        </label>
      </div>

      {filter.dateRange.preset === 'Custom date range' ? (
        <div className="grid grid-cols-1 gap-2.5 rounded-xl border border-navy/10 bg-frost/60 p-3 sm:grid-cols-2">
          <label className="space-y-1 font-semibold text-navy">
            <span className="text-[11px] text-navy-muted">Custom Start Date (ISO)</span>
            <input
              type="date"
              value={filter.dateRange.startDateIso}
              onChange={(e) => onUpdateDateRange({ startDateIso: e.target.value })}
              className="w-full rounded-xl border border-navy/15 bg-surface px-2.5 py-1.5 text-navy"
            />
          </label>
          <label className="space-y-1 font-semibold text-navy">
            <span className="text-[11px] text-navy-muted">Custom End Date (ISO)</span>
            <input
              type="date"
              value={filter.dateRange.endDateIso}
              onChange={(e) => onUpdateDateRange({ endDateIso: e.target.value })}
              className="w-full rounded-xl border border-navy/15 bg-surface px-2.5 py-1.5 text-navy"
            />
          </label>
        </div>
      ) : null}
    </section>
  );
}
