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
import { deriveTrackingAnalytics } from '@/services/mockTracking.service';
import type { WorkspaceRegion } from '@/types/fleet.types';
import type { GeofenceEvent } from '@/types/geofence.types';
import type { LocationAlert } from '@/types/locationAlert.types';
import type { VehicleLocation, VehicleRoute, WarehouseArrival } from '@/types/tracking.types';

interface TrackingAnalyticsPanelProps {
  locations: ReadonlyArray<VehicleLocation>;
  routes: ReadonlyArray<VehicleRoute>;
  geofenceEvents: ReadonlyArray<GeofenceEvent>;
  alerts: ReadonlyArray<LocationAlert>;
  warehouseQueue: ReadonlyArray<WarehouseArrival>;
}

const CHART_COLORS = [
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

export default function TrackingAnalyticsPanel({
  locations,
  routes,
  geofenceEvents,
  alerts,
  warehouseQueue,
}: TrackingAnalyticsPanelProps): JSX.Element {
  const reducedMotion = useReducedMotion();
  const [regionFilter, setRegionFilter] = useState<'All Regions' | WorkspaceRegion>('All Regions');
  const [categoryFilter, setCategoryFilter] = useState('All');

  const analytics = useMemo(
    () =>
      deriveTrackingAnalytics({
        locations,
        routes,
        geofenceEvents,
        alerts,
        warehouseQueue,
        regionFilter,
        categoryFilter,
      }),
    [locations, routes, geofenceEvents, alerts, warehouseQueue, regionFilter, categoryFilter],
  );

  return (
    <div className="space-y-6">
      <div className="fv-card flex flex-wrap items-center gap-3 p-4 text-xs">
        <label className="font-semibold text-navy">
          Region:
          <select
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value as 'All Regions' | WorkspaceRegion)}
            className="ml-2 h-9 rounded-xl border border-navy/15 bg-frost px-2.5 font-semibold text-navy"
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
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="ml-2 h-9 rounded-xl border border-navy/15 bg-frost px-2.5 font-semibold text-navy"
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
          <div className="text-[11px] font-bold uppercase text-navy-muted">
            Tracking Availability
          </div>
          <div className="mt-1 font-display text-2xl font-semibold text-success">
            {analytics.trackingAvailabilityPct}%
          </div>
        </div>
        <div className="fv-card p-4">
          <div className="text-[11px] font-bold uppercase text-navy-muted">Avg Sim Idle</div>
          <div className="mt-1 font-display text-2xl font-semibold text-navy">
            {analytics.avgIdleMin} min
          </div>
        </div>
        <div className="fv-card p-4">
          <div className="text-[11px] font-bold uppercase text-navy-muted">Warehouse Wait</div>
          <div className="mt-1 font-display text-2xl font-semibold text-coral-deep">
            {analytics.avgWarehouseWaitMin} min
          </div>
        </div>
        <div className="fv-card p-4">
          <div className="text-[11px] font-bold uppercase text-navy-muted">Geofence Events</div>
          <div className="mt-1 font-display text-2xl font-semibold text-navy">
            {analytics.geofenceEventCount}
          </div>
        </div>
        <div className="fv-card p-4">
          <div className="text-[11px] font-bold uppercase text-navy-muted">Route Deviations</div>
          <div className="mt-1 font-display text-2xl font-semibold text-coral-deep">
            {analytics.deviationCount}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="fv-card p-5" aria-label="Vehicle movement status chart">
          <h2 className="font-display text-lg font-semibold text-navy">
            Vehicle Movement Distribution (Simulated)
          </h2>
          <div className="mt-4 h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={analytics.movementSeries}
                  dataKey="count"
                  nameKey="status"
                  outerRadius={82}
                  isAnimationActive={!reducedMotion}
                  label
                >
                  {analytics.movementSeries.map((entry, idx) => (
                    <Cell key={entry.status} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={TOOLTIP_STYLE} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="fv-card p-5" aria-label="Location update freshness chart">
          <h2 className="font-display text-lg font-semibold text-navy">
            Location Update Freshness
          </h2>
          <div className="mt-4 h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.freshnessSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--fv-line)" />
                <XAxis dataKey="freshness" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar
                  dataKey="count"
                  name="Vehicles"
                  fill="var(--fv-navy)"
                  radius={[8, 8, 0, 0]}
                  isAnimationActive={!reducedMotion}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="fv-card p-5" aria-label="Location alert distribution">
          <h2 className="font-display text-lg font-semibold text-navy">
            Location Alert Categories
          </h2>
          <div className="mt-4 h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.alertSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--fv-line)" />
                <XAxis dataKey="category" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar
                  dataKey="count"
                  name="Alerts"
                  fill="var(--fv-coral)"
                  radius={[8, 8, 0, 0]}
                  isAnimationActive={!reducedMotion}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="fv-card p-5" aria-label="Trip route progress breakdown">
          <h2 className="font-display text-lg font-semibold text-navy">
            Corridor Trip Progress (%)
          </h2>
          <div className="mt-4 h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.routeProgressSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--fv-line)" />
                <XAxis dataKey="trip" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar
                  dataKey="progressPct"
                  name="Progress %"
                  fill="var(--fv-powder-deep)"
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
