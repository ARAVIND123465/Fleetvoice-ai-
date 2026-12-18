import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import type { Invoice } from '@/types/invoice.types';
import type { UsageEvent, UsageResourceType } from '@/types/usage.types';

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

export default function BillingAnalyticsPanel({
  events,
  invoices,
}: {
  events: ReadonlyArray<UsageEvent>;
  invoices: ReadonlyArray<Invoice>;
}): JSX.Element {
  const reducedMotion = useReducedMotion();
  const [resourceFilter, setResourceFilter] = useState<'All' | UsageResourceType>('All');

  const filteredEvents = useMemo(
    () =>
      events.filter(
        (e) =>
          (resourceFilter === 'All' || e.resourceType === resourceFilter) &&
          e.billingEligibility === 'Billable Preview',
      ),
    [events, resourceFilter],
  );

  const invoiceHistorySeries = useMemo(
    () =>
      [...invoices]
        .sort((a, b) => a.issueDateIso.localeCompare(b.issueDateIso))
        .map((inv) => ({
          label: inv.billingPeriodLabel.slice(0, 8),
          totalMajor: Math.round(inv.totalMinorUnits / 100),
          usageMajor: Math.round(inv.usageChargesMinorUnits / 100),
        })),
    [invoices],
  );

  const serviceBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    filteredEvents.forEach((ev) => {
      map.set(ev.resourceType, (map.get(ev.resourceType) ?? 0) + ev.quantity);
    });
    return Array.from(map.entries())
      .slice(0, 5)
      .map(([label, value]) => ({ label, value }));
  }, [filteredEvents]);

  return (
    <div className="space-y-5 text-xs">
      <div className="fv-card flex flex-wrap items-center justify-between gap-2 p-4">
        <strong className="text-navy">Billing &amp; Metered Consumption Visualizations</strong>
        <select
          aria-label="Filter billing charts by resource"
          value={resourceFilter}
          onChange={(e) => setResourceFilter(e.target.value as 'All' | UsageResourceType)}
          className="rounded-xl border border-navy/15 bg-frost/75 px-3 py-1.5 font-semibold text-navy"
        >
          <option value="All">All Resource Meters</option>
          <option value="voice_call_minutes">Voice AI Minutes</option>
          <option value="llm_input_tokens">LLM Input Tokens</option>
          <option value="workflow_executions">Workflow Executions</option>
          <option value="api_requests">API Requests</option>
        </select>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <figure className="fv-card p-5">
          <strong className="block font-display text-base font-semibold text-navy">
            Historical Demonstration Invoice Totals
          </strong>
          <p className="mb-3 text-[11px] text-navy-muted">
            Demonstration invoice history only — not audited corporate spend.
          </p>
          <div className="h-64 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={invoiceHistorySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--fv-line)" />
                <XAxis dataKey="label" tick={{ fill: 'var(--fv-navy-muted)', fontSize: 11 }} />
                <YAxis tick={{ fill: 'var(--fv-navy-muted)', fontSize: 11 }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar
                  dataKey="totalMajor"
                  name="Total (Major Currency)"
                  fill="var(--fv-navy)"
                  radius={[6, 6, 0, 0]}
                  isAnimationActive={!reducedMotion}
                />
                <Bar
                  dataKey="usageMajor"
                  name="Usage Charges (Major)"
                  fill="var(--fv-coral)"
                  radius={[6, 6, 0, 0]}
                  isAnimationActive={!reducedMotion}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <figcaption className="mt-2 text-[11px] text-navy-muted">
            Accessible summary:{' '}
            {invoiceHistorySeries.map((i) => `${i.label}: ${i.totalMajor}`).join(' · ')}
          </figcaption>
        </figure>

        <figure className="fv-card p-5">
          <strong className="block font-display text-base font-semibold text-navy">
            Service Consumption Breakdown (Billable Preview)
          </strong>
          <p className="mb-3 text-[11px] text-navy-muted">
            Non-billable sandbox tests &amp; waived retries are excluded cleanly.
          </p>
          <div className="h-64 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={serviceBreakdown}
                  dataKey="value"
                  nameKey="label"
                  innerRadius={45}
                  outerRadius={78}
                  paddingAngle={3}
                  isAnimationActive={!reducedMotion}
                >
                  {serviceBreakdown.map((entry, idx) => (
                    <Cell key={entry.label} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <figcaption className="mt-2 text-[11px] text-navy-muted">
            Accessible summary: {serviceBreakdown.map((s) => `${s.label}: ${s.value}`).join(', ')}
          </figcaption>
        </figure>
      </div>

      <figure className="fv-card p-5">
        <strong className="block font-display text-base font-semibold text-navy">
          Voice Usage vs Allowance Trend (Simulated Monthly Curve)
        </strong>
        <p className="mb-3 text-[11px] text-navy-muted">
          Weekly progression comparing accumulated voice minutes against allowance curve.
        </p>
        <div className="h-56 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={[
                { week: 'Week 1', minutes: 1080, allowanceTarget: 1500 },
                { week: 'Week 2', minutes: 2240, allowanceTarget: 3000 },
                { week: 'Week 3', minutes: 3490, allowanceTarget: 4500 },
                { week: 'Week 4', minutes: 4680, allowanceTarget: 6000 },
              ]}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="var(--fv-line)" />
              <XAxis dataKey="week" tick={{ fill: 'var(--fv-navy-muted)', fontSize: 11 }} />
              <YAxis tick={{ fill: 'var(--fv-navy-muted)', fontSize: 11 }} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <Line
                type="monotone"
                dataKey="minutes"
                name="Cumulative Voice Mins (Sim)"
                stroke="var(--fv-navy)"
                strokeWidth={2.5}
                isAnimationActive={!reducedMotion}
              />
              <Line
                type="monotone"
                dataKey="allowanceTarget"
                name="Linear Allowance Pace"
                stroke="var(--fv-coral)"
                strokeDasharray="4 4"
                isAnimationActive={!reducedMotion}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <figcaption className="mt-2 text-[11px] text-navy-muted">
          Accessible summary: Week 1 (1,080m) through Week 4 (4,680m cumulative vs 6,000m limit).
        </figcaption>
      </figure>
    </div>
  );
}
