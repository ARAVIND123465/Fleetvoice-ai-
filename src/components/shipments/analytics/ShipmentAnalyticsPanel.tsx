import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { OPERATIONAL_REGIONS } from '@/data/fleet.mock';
import { SHIPMENT_CATEGORIES } from '@/data/shipments.mock';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { deriveShipmentAnalytics } from '@/services/mockShipment.service';
import type { Customer } from '@/types/customer.types';
import type { Vehicle, WorkspaceRegion } from '@/types/fleet.types';
import type { Shipment } from '@/types/shipment.types';

interface ShipmentAnalyticsPanelProps {
  shipments: ReadonlyArray<Shipment>;
  vehicles: ReadonlyArray<Vehicle>;
  customers: ReadonlyArray<Customer>;
}

const SERIES_COLORS = [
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

export default function ShipmentAnalyticsPanel({
  shipments,
  vehicles,
  customers,
}: ShipmentAnalyticsPanelProps): JSX.Element {
  const reducedMotion = useReducedMotion();
  const [regionFilter, setRegionFilter] = useState<'All Regions' | WorkspaceRegion>('All Regions');
  const [customerFilter, setCustomerFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');

  const analytics = useMemo(
    () =>
      deriveShipmentAnalytics(shipments, vehicles, {
        region: regionFilter,
        customerId: customerFilter,
        category: categoryFilter,
      }),
    [shipments, vehicles, regionFilter, customerFilter, categoryFilter],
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
          Customer:
          <select
            value={customerFilter}
            onChange={(e) => setCustomerFilter(e.target.value)}
            className="ml-2 h-9 rounded-xl border border-navy/15 bg-frost px-2.5 font-semibold text-navy"
          >
            <option value="All">All Customers</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.companyName}
              </option>
            ))}
          </select>
        </label>

        <label className="font-semibold text-navy">
          Category:
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="ml-2 h-9 rounded-xl border border-navy/15 bg-frost px-2.5 font-semibold text-navy"
          >
            <option value="All">All Categories</option>
            {SHIPMENT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="fv-card p-4">
          <div className="text-[11px] font-bold uppercase text-navy-muted">Shipments in Scope</div>
          <div className="mt-1 font-display text-2xl font-semibold text-navy">
            {analytics.kpis.totalShipments}
          </div>
        </div>
        <div className="fv-card p-4">
          <div className="text-[11px] font-bold uppercase text-navy-muted">On-Time Rate</div>
          <div className="mt-1 font-display text-2xl font-semibold text-success">
            {analytics.kpis.onTimeRatePct}%
          </div>
        </div>
        <div className="fv-card p-4">
          <div className="text-[11px] font-bold uppercase text-navy-muted">Avg Delivery Delay</div>
          <div className="mt-1 font-display text-2xl font-semibold text-coral-deep">
            {analytics.avgDelayMinutes} min
          </div>
        </div>
        <div className="fv-card p-4">
          <div className="text-[11px] font-bold uppercase text-navy-muted">Delayed Shipments</div>
          <div className="mt-1 font-display text-2xl font-semibold text-navy">
            {analytics.kpis.delayedShipments}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="fv-card p-5" aria-label="Shipment volume trend">
          <h2 className="font-display text-lg font-semibold text-navy">
            Daily Volume &amp; Completion Trend (Illustrative)
          </h2>
          <div className="mt-4 h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={analytics.dailyTrendSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--fv-line)" />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Line
                  type="monotone"
                  dataKey="scheduled"
                  name="Total"
                  stroke="var(--fv-navy)"
                  strokeWidth={2}
                  isAnimationActive={!reducedMotion}
                />
                <Line
                  type="monotone"
                  dataKey="delayed"
                  name="Delayed"
                  stroke="var(--fv-coral)"
                  strokeWidth={2}
                  isAnimationActive={!reducedMotion}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="fv-card p-5" aria-label="Shipment status breakdown">
          <h2 className="font-display text-lg font-semibold text-navy">
            Shipment Status Distribution
          </h2>
          <div className="mt-4 h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={analytics.statusSeries}
                  dataKey="count"
                  nameKey="status"
                  outerRadius={84}
                  isAnimationActive={!reducedMotion}
                  label
                >
                  {analytics.statusSeries.map((entry, idx) => (
                    <Cell key={entry.status} fill={SERIES_COLORS[idx % SERIES_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={TOOLTIP_STYLE} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="fv-card p-5" aria-label="Region shipment distribution">
          <h2 className="font-display text-lg font-semibold text-navy">
            Shipments by Operational Region
          </h2>
          <div className="mt-4 h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.regionSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--fv-line)" />
                <XAxis dataKey="region" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar
                  dataKey="count"
                  name="Shipments"
                  fill="var(--fv-navy)"
                  radius={[8, 8, 0, 0]}
                  isAnimationActive={!reducedMotion}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="fv-card p-5" aria-label="Vehicle cargo capacity utilization">
          <h2 className="font-display text-lg font-semibold text-navy">
            Vehicle Capacity Utilization (%)
          </h2>
          <div className="mt-4 h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.capacitySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--fv-line)" />
                <XAxis dataKey="shipment" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar
                  dataKey="utilizationPct"
                  name="Capacity %"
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
