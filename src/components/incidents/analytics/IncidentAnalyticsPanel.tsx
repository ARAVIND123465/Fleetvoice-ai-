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
import { EXTENDED_INCIDENT_CATEGORIES, EXTENDED_INCIDENT_SEVERITIES } from '@/data/incidents.mock';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { deriveIncidentAnalytics } from '@/services/mockIncident.service';
import type { ApprovalRequest } from '@/types/approval.types';
import type { WorkspaceRegion } from '@/types/fleet.types';
import type {
  Escalation,
  ExtendedIncidentCategory,
  ExtendedIncidentSeverity,
  Incident,
  SLAPolicy,
} from '@/types/incident.types';
import type { RecoveryPlan } from '@/types/recovery.types';

interface IncidentAnalyticsPanelProps {
  incidents: ReadonlyArray<Incident>;
  recoveryPlans: ReadonlyArray<RecoveryPlan>;
  approvals: ReadonlyArray<ApprovalRequest>;
  escalations: ReadonlyArray<Escalation>;
  policies: ReadonlyArray<SLAPolicy>;
}

const CHART_COLORS = [
  'var(--fv-navy)',
  'var(--fv-coral)',
  'var(--fv-powder-deep)',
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

export default function IncidentAnalyticsPanel({
  incidents,
  recoveryPlans,
  approvals,
  escalations,
  policies,
}: IncidentAnalyticsPanelProps): JSX.Element {
  const reducedMotion = useReducedMotion();
  const [categoryFilter, setCategoryFilter] = useState<'All' | ExtendedIncidentCategory>('All');
  const [severityFilter, setSeverityFilter] = useState<'All' | ExtendedIncidentSeverity>('All');
  const [regionFilter, setRegionFilter] = useState<
    'All Regions' | Exclude<WorkspaceRegion, 'All Regions'>
  >('All Regions');

  const analytics = useMemo(
    () =>
      deriveIncidentAnalytics({
        incidents,
        recoveryPlans,
        approvals,
        escalations,
        policies,
        categoryFilter,
        severityFilter,
        regionFilter,
      }),
    [
      incidents,
      recoveryPlans,
      approvals,
      escalations,
      policies,
      categoryFilter,
      severityFilter,
      regionFilter,
    ],
  );

  return (
    <div className="space-y-6 text-xs">
      <div className="fv-card grid grid-cols-1 gap-3 p-4 sm:grid-cols-3">
        <label className="space-y-1 font-semibold text-navy">
          <span>Category Filter</span>
          <select
            aria-label="Filter incident analytics by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'All' | ExtendedIncidentCategory)}
            className="w-full rounded-xl border border-navy/15 bg-frost/60 px-3 py-2 text-navy"
          >
            <option value="All">All Categories</option>
            {EXTENDED_INCIDENT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Severity Filter</span>
          <select
            aria-label="Filter incident analytics by severity"
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value as 'All' | ExtendedIncidentSeverity)}
            className="w-full rounded-xl border border-navy/15 bg-frost/60 px-3 py-2 text-navy"
          >
            <option value="All">All Severities</option>
            {EXTENDED_INCIDENT_SEVERITIES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Operational Region</span>
          <select
            aria-label="Filter incident analytics by region"
            value={regionFilter}
            onChange={(e) =>
              setRegionFilter(
                e.target.value as 'All Regions' | Exclude<WorkspaceRegion, 'All Regions'>,
              )
            }
            className="w-full rounded-xl border border-navy/15 bg-frost/60 px-3 py-2 text-navy"
          >
            {OPERATIONAL_REGIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div className="fv-card p-4">
          <span className="font-bold uppercase text-navy-muted">Avg Resolution</span>
          <strong className="mt-1 block font-display text-2xl font-semibold text-navy">
            {analytics.avgResolutionMinutes}m
          </strong>
        </div>
        <div className="fv-card p-4">
          <span className="font-bold uppercase text-navy-muted">Avg Acknowledgement</span>
          <strong className="mt-1 block font-display text-2xl font-semibold text-navy">
            {analytics.avgAcknowledgementMinutes}m
          </strong>
        </div>
        <div className="fv-card p-4">
          <span className="font-bold uppercase text-navy-muted">Demo SLA Target</span>
          <strong className="mt-1 block font-display text-2xl font-semibold text-navy">
            {analytics.slaWithinTargetPct}%
          </strong>
        </div>
        <div className="fv-card p-4">
          <span className="font-bold uppercase text-navy-muted">Recovery Success</span>
          <strong className="mt-1 block font-display text-2xl font-semibold text-navy">
            {analytics.recoverySuccessRatePct}%
          </strong>
        </div>
        <div className="fv-card p-4">
          <span className="font-bold uppercase text-navy-muted">Human Approval Freq</span>
          <strong className="mt-1 block font-display text-2xl font-semibold text-navy">
            {analytics.humanApprovalFrequencyPct}%
          </strong>
        </div>
        <div className="fv-card p-4">
          <span className="font-bold uppercase text-navy-muted">Escalation Freq</span>
          <strong className="mt-1 block font-display text-2xl font-semibold text-coral-ink">
            {analytics.escalationFrequencyPct}%
          </strong>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="fv-card p-5" aria-label="Incident category breakdown chart">
          <h2 className="font-display text-lg font-semibold text-navy">
            Category Distribution (Illustrative)
          </h2>
          <div className="mt-3 h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.categoryDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--fv-line)" />
                <XAxis dataKey="category" stroke="var(--fv-muted)" fontSize={10} />
                <YAxis allowDecimals={false} stroke="var(--fv-muted)" fontSize={11} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar
                  dataKey="count"
                  fill="var(--fv-navy)"
                  radius={[8, 8, 0, 0]}
                  isAnimationActive={!reducedMotion}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="fv-card p-5" aria-label="Incident severity distribution chart">
          <h2 className="font-display text-lg font-semibold text-navy">
            Severity &amp; SLA Mix (Illustrative)
          </h2>
          <div className="mt-3 h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={analytics.severityDistribution}
                  dataKey="count"
                  nameKey="severity"
                  innerRadius={52}
                  outerRadius={88}
                  isAnimationActive={!reducedMotion}
                >
                  {analytics.severityDistribution.map((entry, idx) => (
                    <Cell key={entry.severity} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={TOOLTIP_STYLE} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="fv-card p-5" aria-label="Incident volume over time chart">
          <h2 className="font-display text-lg font-semibold text-navy">
            Incident Volume vs Resolution Windows
          </h2>
          <div className="mt-3 h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.volumeTrendSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--fv-line)" />
                <XAxis dataKey="label" stroke="var(--fv-muted)" fontSize={11} />
                <YAxis allowDecimals={false} stroke="var(--fv-muted)" fontSize={11} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar
                  dataKey="incidents"
                  fill="var(--fv-coral)"
                  radius={[6, 6, 0, 0]}
                  isAnimationActive={!reducedMotion}
                />
                <Bar
                  dataKey="resolved"
                  fill="var(--fv-success)"
                  radius={[6, 6, 0, 0]}
                  isAnimationActive={!reducedMotion}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="fv-card p-5" aria-label="Regional incident spread chart">
          <h2 className="font-display text-lg font-semibold text-navy">
            Regional Incident Distribution
          </h2>
          <div className="mt-3 h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.regionDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--fv-line)" />
                <XAxis dataKey="region" stroke="var(--fv-muted)" fontSize={10} />
                <YAxis allowDecimals={false} stroke="var(--fv-muted)" fontSize={11} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar
                  dataKey="count"
                  fill="var(--fv-powder-deep)"
                  radius={[6, 6, 0, 0]}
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
