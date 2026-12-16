import { useState } from 'react';
import {
  Area,
  AreaChart,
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
import { useReducedMotion } from '@/hooks';
import type { DashboardMetricsSummary } from '@/types/dashboard.types';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { cn } from '@/lib/utils';

type ChartCategoryTab = 'voice' | 'logistics' | 'incidents';

interface OperationalChartsProps {
  metrics: DashboardMetricsSummary;
}

const TOOLTIP_STYLE = {
  backgroundColor: 'var(--fv-surface)',
  border: '1px solid var(--fv-line)',
  borderRadius: '12px',
  color: 'var(--fv-navy)',
  fontSize: '12px',
};

const OUTCOME_COLORS = ['var(--fv-navy)', 'var(--fv-coral)'] as const;

export default function OperationalCharts({ metrics }: OperationalChartsProps): JSX.Element {
  const reducedMotion = useReducedMotion();
  const [activeTab, setActiveTab] = useState<ChartCategoryTab>('voice');
  const animate = !reducedMotion;

  return (
    <section aria-label="Operational analytics" className="fv-card space-y-5 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-navy/10 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-xl font-semibold text-navy">Operational Analytics</h2>
            <StatusBadge tone="powder">Simulated &amp; Derived</StatusBadge>
          </div>
          <p className="mt-1 text-xs text-navy-muted">
            Interactive charts computed directly from active workspace records and selected filters.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Analytics view categories"
          className="flex flex-wrap gap-1.5"
        >
          {[
            { id: 'voice' as const, label: 'Voice & Languages' },
            { id: 'logistics' as const, label: 'Shipments & Fleet' },
            { id: 'incidents' as const, label: 'Incidents & Resolution' },
          ].map((tab) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'min-h-[34px] rounded-full border px-3.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral',
                  selected
                    ? 'border-navy bg-navy text-frost'
                    : 'border-navy/15 bg-frost text-navy-muted hover:text-navy',
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {activeTab === 'voice' ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {/* Daily Voice Call Volume */}
          <div className="rounded-2xl border border-navy/10 bg-frost/55 p-4">
            <h3 className="text-sm font-bold text-navy">Daily Voice Call Volume</h3>
            <p className="mt-0.5 text-[11px] text-navy-muted">
              Simulated calls vs AI-resolved counts across active buckets
            </p>
            <div
              className="mt-3 h-[210px] w-full"
              role="img"
              aria-label="Daily voice call volume chart"
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={[...metrics.dailyCallsSeries]}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--fv-line)" vertical={false} />
                  <XAxis dataKey="day" tick={{ fill: 'var(--fv-muted)', fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fill: 'var(--fv-muted)', fontSize: 11 }} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar
                    dataKey="calls"
                    name="Total Calls"
                    fill="var(--fv-navy)"
                    radius={[6, 6, 0, 0]}
                    isAnimationActive={animate}
                  />
                  <Bar
                    dataKey="aiResolved"
                    name="AI Resolved"
                    fill="var(--fv-powder-deep)"
                    radius={[6, 6, 0, 0]}
                    isAnimationActive={animate}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Voice Call Resolution Outcomes */}
          <div className="rounded-2xl border border-navy/10 bg-frost/55 p-4">
            <h3 className="text-sm font-bold text-navy">Voice Call Resolution Outcomes</h3>
            <p className="mt-0.5 text-[11px] text-navy-muted">
              Share resolved autonomously vs escalated/pending
            </p>
            <div
              className="mt-3 h-[210px] w-full"
              role="img"
              aria-label="Voice call resolution outcomes donut chart"
            >
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={[...metrics.resolutionOutcomeSeries]}
                    dataKey="count"
                    nameKey="outcome"
                    innerRadius={45}
                    outerRadius={72}
                    stroke="none"
                    isAnimationActive={animate}
                  >
                    {metrics.resolutionOutcomeSeries.map((entry, idx) => (
                      <Cell
                        key={entry.outcome}
                        fill={OUTCOME_COLORS[idx % OUTCOME_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Conversation Language Distribution */}
          <div className="rounded-2xl border border-navy/10 bg-frost/55 p-4">
            <h3 className="text-sm font-bold text-navy">Conversation Language Distribution</h3>
            <p className="mt-0.5 text-[11px] text-navy-muted">
              Breakdown across English, Tamil, Hindi, and Kannada
            </p>
            <div
              className="mt-3 h-[210px] w-full"
              role="img"
              aria-label="Conversation language distribution chart"
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={[...metrics.languageDistributionSeries]}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--fv-line)" vertical={false} />
                  <XAxis dataKey="language" tick={{ fill: 'var(--fv-muted)', fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fill: 'var(--fv-muted)', fontSize: 11 }} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Bar
                    dataKey="calls"
                    name="Simulated Calls"
                    fill="var(--fv-coral)"
                    radius={[6, 6, 0, 0]}
                    isAnimationActive={animate}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      ) : activeTab === 'logistics' ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Shipment Delivery Performance */}
          <div className="rounded-2xl border border-navy/10 bg-frost/55 p-4">
            <h3 className="text-sm font-bold text-navy">Shipment Delivery Performance</h3>
            <p className="mt-0.5 text-[11px] text-navy-muted">
              Active corridor distribution by lifecycle status
            </p>
            <div
              className="mt-3 h-[230px] w-full"
              role="img"
              aria-label="Shipment delivery performance bar chart"
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={[...metrics.shipmentPerformanceSeries]}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--fv-line)" vertical={false} />
                  <XAxis dataKey="status" tick={{ fill: 'var(--fv-muted)', fontSize: 10 }} />
                  <YAxis allowDecimals={false} tick={{ fill: 'var(--fv-muted)', fontSize: 11 }} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Bar
                    dataKey="count"
                    name="Shipments"
                    fill="var(--fv-navy)"
                    radius={[6, 6, 0, 0]}
                    isAnimationActive={animate}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Fleet Utilization */}
          <div className="rounded-2xl border border-navy/10 bg-frost/55 p-4">
            <h3 className="text-sm font-bold text-navy">Fleet Utilization</h3>
            <p className="mt-0.5 text-[11px] text-navy-muted">
              Vehicle allocation across transit, warehouse, delay, breakdown, and idle states
            </p>
            <div
              className="mt-3 h-[230px] w-full"
              role="img"
              aria-label="Fleet utilization breakdown chart"
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={[...metrics.fleetUtilizationSeries]}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--fv-line)" vertical={false} />
                  <XAxis dataKey="state" tick={{ fill: 'var(--fv-muted)', fontSize: 10 }} />
                  <YAxis allowDecimals={false} tick={{ fill: 'var(--fv-muted)', fontSize: 11 }} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Bar
                    dataKey="vehicles"
                    name="Vehicles"
                    fill="var(--fv-powder-deep)"
                    radius={[6, 6, 0, 0]}
                    isAnimationActive={animate}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Incident Trends */}
          <div className="rounded-2xl border border-navy/10 bg-frost/55 p-4">
            <h3 className="text-sm font-bold text-navy">Incident Trends</h3>
            <p className="mt-0.5 text-[11px] text-navy-muted">
              Historical vs current corridor exception volume (illustrative comparison)
            </p>
            <div
              className="mt-3 h-[230px] w-full"
              role="img"
              aria-label="Incident trends area chart"
            >
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={[...metrics.incidentTrendSeries]}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--fv-line)" vertical={false} />
                  <XAxis dataKey="period" tick={{ fill: 'var(--fv-muted)', fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fill: 'var(--fv-muted)', fontSize: 11 }} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Area
                    type="monotone"
                    dataKey="incidents"
                    name="Incidents"
                    stroke="var(--fv-coral)"
                    fill="var(--fv-coral-soft)"
                    isAnimationActive={animate}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Average Resolution Time */}
          <div className="rounded-2xl border border-navy/10 bg-frost/55 p-4">
            <h3 className="text-sm font-bold text-navy">Average Resolution Time (min)</h3>
            <p className="mt-0.5 text-[11px] text-navy-muted">
              Mean turnaround from detection to closure across periods
            </p>
            <div
              className="mt-3 h-[230px] w-full"
              role="img"
              aria-label="Average incident resolution time line chart"
            >
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={[...metrics.incidentTrendSeries]}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--fv-line)" vertical={false} />
                  <XAxis dataKey="period" tick={{ fill: 'var(--fv-muted)', fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fill: 'var(--fv-muted)', fontSize: 11 }} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Line
                    type="monotone"
                    dataKey="avgResolutionMins"
                    name="Avg Minutes"
                    stroke="var(--fv-navy)"
                    strokeWidth={2.5}
                    dot={{ fill: 'var(--fv-coral)', r: 4 }}
                    isAnimationActive={animate}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
