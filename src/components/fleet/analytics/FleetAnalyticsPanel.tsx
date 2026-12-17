import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { FLEET_VEHICLE_TYPES, OPERATIONAL_REGIONS } from '@/data/fleet.mock';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { deriveFleetAnalytics } from '@/services/mockFleet.service';
import type { Vehicle, WorkspaceRegion } from '@/types/fleet.types';
import type { ControlTowerIncident } from '@/types/incident.types';
import type { MaintenanceRecord } from '@/types/maintenance.types';

interface FleetAnalyticsPanelProps {
  vehicles: ReadonlyArray<Vehicle>;
  maintenance: ReadonlyArray<MaintenanceRecord>;
  incidents: ReadonlyArray<ControlTowerIncident>;
}

const CHART_SERIES_COLORS = [
  'var(--fv-navy)',
  'var(--fv-powder-deep)',
  'var(--fv-coral)',
  'var(--fv-success)',
  'var(--fv-navy-mid)',
] as const;

const TOOLTIP_STYLE = {
  backgroundColor: 'var(--fv-surface)',
  border: '1px solid var(--fv-line)',
  borderRadius: '12px',
  color: 'var(--fv-navy)',
  fontSize: '12px',
};

export default function FleetAnalyticsPanel({
  vehicles,
  maintenance,
  incidents,
}: FleetAnalyticsPanelProps): JSX.Element {
  const reducedMotion = useReducedMotion();
  const [regionFilter, setRegionFilter] = useState<'All Regions' | WorkspaceRegion>('All Regions');
  const [typeFilter, setTypeFilter] = useState('All');

  const analytics = useMemo(
    () => deriveFleetAnalytics(vehicles, maintenance, incidents, regionFilter, typeFilter),
    [vehicles, maintenance, incidents, regionFilter, typeFilter],
  );

  return (
    <div className="space-y-6">
      <div className="fv-card flex flex-wrap items-center gap-3 p-4 text-xs">
        <label className="font-semibold text-navy">
          Operational Region:
          <select
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value as 'All Regions' | WorkspaceRegion)}
            className="ml-2 h-9 rounded-xl border border-navy/15 bg-frost px-2.5 text-xs font-semibold text-navy"
          >
            {OPERATIONAL_REGIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </label>

        <label className="font-semibold text-navy">
          Vehicle Class:
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="ml-2 h-9 rounded-xl border border-navy/15 bg-frost px-2.5 text-xs font-semibold text-navy"
          >
            <option value="All">All Vehicle Types</option>
            {FLEET_VEHICLE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="fv-card p-4">
          <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-navy-muted">
            Fleet Utilization
          </div>
          <div className="mt-1 font-display text-2xl font-semibold text-navy">
            {analytics.utilizationPct}%
          </div>
        </div>
        <div className="fv-card p-4">
          <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-navy-muted">
            Vehicle Availability
          </div>
          <div className="mt-1 font-display text-2xl font-semibold text-success">
            {analytics.availabilityPct}%
          </div>
        </div>
        <div className="fv-card p-4">
          <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-navy-muted">
            Maintenance Orders
          </div>
          <div className="mt-1 font-display text-2xl font-semibold text-navy">
            {analytics.maintenanceFrequencyCount}
          </div>
        </div>
        <div className="fv-card p-4">
          <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-navy-muted">
            Breakdown Signals
          </div>
          <div className="mt-1 font-display text-2xl font-semibold text-coral-deep">
            {analytics.breakdownFrequencyCount}
          </div>
        </div>
        <div className="fv-card p-4">
          <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-navy-muted">
            Est. Maintenance Cost
          </div>
          <div className="mt-1 font-display text-2xl font-semibold text-navy">
            ₹{analytics.totalEstimatedMaintCostInr.toLocaleString()}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="fv-card p-5" aria-label="Vehicle status distribution chart">
          <h2 className="font-display text-lg font-semibold text-navy">
            Vehicle Status Distribution (Simulated)
          </h2>
          <p className="mt-1 text-xs text-navy-muted">
            Calculated directly from workspace fleet records after applied filters.
          </p>
          <div className="mt-4 h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={analytics.statusSeries}
                  dataKey="count"
                  nameKey="status"
                  outerRadius={88}
                  isAnimationActive={!reducedMotion}
                  label
                >
                  {analytics.statusSeries.map((entry, idx) => (
                    <Cell
                      key={entry.status}
                      fill={CHART_SERIES_COLORS[idx % CHART_SERIES_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip contentStyle={TOOLTIP_STYLE} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="fv-card p-5" aria-label="Maintenance cost estimates by category chart">
          <h2 className="font-display text-lg font-semibold text-navy">
            Maintenance Frequency &amp; Cost Estimates (INR)
          </h2>
          <p className="mt-1 text-xs text-navy-muted">
            Illustrative category breakdown across scheduled, active, and completed service logs.
          </p>
          <div className="mt-4 h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.maintenanceCategorySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--fv-line)" />
                <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar
                  dataKey="estCostInr"
                  name="Estimated Cost (INR)"
                  fill="var(--fv-navy)"
                  radius={[8, 8, 0, 0]}
                  isAnimationActive={!reducedMotion}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
}
