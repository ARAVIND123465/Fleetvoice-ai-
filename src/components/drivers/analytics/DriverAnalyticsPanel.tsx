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
import { OPERATIONAL_REGIONS } from '@/data/fleet.mock';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { deriveDriverAnalytics } from '@/services/mockDriver.service';
import type { Driver, DriverCheckIn } from '@/types/driver.types';
import type { WorkspaceRegion } from '@/types/fleet.types';
import type { ControlTowerIncident } from '@/types/incident.types';

interface DriverAnalyticsPanelProps {
  drivers: ReadonlyArray<Driver>;
  checkIns: ReadonlyArray<DriverCheckIn>;
  incidents: ReadonlyArray<ControlTowerIncident>;
}

const COLORS = ['var(--fv-navy)', 'var(--fv-powder-deep)', 'var(--fv-coral)', 'var(--fv-success)'];

const TOOLTIP_STYLE = {
  backgroundColor: 'var(--fv-surface)',
  border: '1px solid var(--fv-line)',
  borderRadius: '12px',
  color: 'var(--fv-navy)',
  fontSize: '12px',
};

export default function DriverAnalyticsPanel({
  drivers,
  checkIns,
  incidents,
}: DriverAnalyticsPanelProps): JSX.Element {
  const reducedMotion = useReducedMotion();
  const [regionFilter, setRegionFilter] = useState<'All Regions' | WorkspaceRegion>('All Regions');

  const analytics = useMemo(
    () => deriveDriverAnalytics(drivers, checkIns, incidents, regionFilter),
    [drivers, checkIns, incidents, regionFilter],
  );

  return (
    <div className="space-y-6">
      <div className="fv-card flex flex-wrap items-center justify-between gap-3 p-4 text-xs">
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
        <span className="text-navy-muted">
          Illustrative operational aggregates only — no driver scoring or automated personnel
          actions.
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <div className="fv-card p-4">
          <div className="text-[11px] font-bold uppercase text-navy-muted">Roster Count</div>
          <div className="mt-1 font-display text-2xl font-semibold text-navy">
            {analytics.totalDrivers}
          </div>
        </div>
        <div className="fv-card p-4">
          <div className="text-[11px] font-bold uppercase text-navy-muted">Check-In Completion</div>
          <div className="mt-1 font-display text-2xl font-semibold text-success">
            {analytics.checkInCompletionRatePct}%
          </div>
        </div>
        <div className="fv-card p-4">
          <div className="text-[11px] font-bold uppercase text-navy-muted">
            Check-In Incidents Linked
          </div>
          <div className="mt-1 font-display text-2xl font-semibold text-coral-deep">
            {analytics.reportedIncidentFrequency}
          </div>
        </div>
        <div className="fv-card p-4">
          <div className="text-[11px] font-bold uppercase text-navy-muted">Workspace Incidents</div>
          <div className="mt-1 font-display text-2xl font-semibold text-navy">
            {analytics.workspaceIncidentCount}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="fv-card p-5" aria-label="Driver preferred language distribution">
          <h2 className="font-display text-lg font-semibold text-navy">
            Preferred Voice Language Distribution
          </h2>
          <div className="mt-4 h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={analytics.languageSeries}
                  dataKey="count"
                  nameKey="language"
                  outerRadius={80}
                  isAnimationActive={!reducedMotion}
                  label
                >
                  {analytics.languageSeries.map((entry, idx) => (
                    <Cell key={entry.language} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={TOOLTIP_STYLE} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="fv-card p-5" aria-label="Driver availability breakdown">
          <h2 className="font-display text-lg font-semibold text-navy">
            Driver Availability Breakdown
          </h2>
          <div className="mt-4 h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.availabilitySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--fv-line)" />
                <XAxis dataKey="status" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar
                  dataKey="count"
                  name="Drivers"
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
