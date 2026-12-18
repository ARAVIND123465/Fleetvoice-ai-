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
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { INTEGRATION_CATEGORY_LIST } from '@/schemas/integration.schema';
import { deriveIntegrationAnalytics } from '@/services/mockIntegration.service';
import type {
  IntegrationCategory,
  IntegrationConnection,
  IntegrationLog,
} from '@/types/integration.types';
import type { MCPToolExecution } from '@/types/mcp.types';
import type { WebhookEvent } from '@/types/webhook.types';

const CHART_COLORS = [
  'var(--fv-navy)',
  'var(--fv-success)',
  'var(--fv-coral)',
  'var(--fv-powder-deep)',
  'var(--fv-navy-mid)',
] as const;

const TOOLTIP_STYLE = {
  backgroundColor: 'var(--fv-surface)',
  border: '1px solid var(--fv-line)',
  borderRadius: '12px',
  color: 'var(--fv-navy)',
  fontSize: '12px',
};

interface IntegrationAnalyticsPanelProps {
  connections: ReadonlyArray<IntegrationConnection>;
  logs: ReadonlyArray<IntegrationLog>;
  webhookEvents: ReadonlyArray<WebhookEvent>;
  mcpExecutions: ReadonlyArray<MCPToolExecution>;
}

export default function IntegrationAnalyticsPanel({
  connections,
  logs,
  webhookEvents,
  mcpExecutions,
}: IntegrationAnalyticsPanelProps): JSX.Element {
  const reducedMotion = useReducedMotion();
  const [categoryFilter, setCategoryFilter] = useState<'All' | IntegrationCategory>('All');
  const [connectionFilter, setConnectionFilter] = useState('All');

  const analytics = useMemo(
    () =>
      deriveIntegrationAnalytics({
        connections,
        logs,
        webhookEvents,
        mcpExecutions,
        categoryFilter,
        connectionFilter,
      }),
    [connections, logs, webhookEvents, mcpExecutions, categoryFilter, connectionFilter],
  );

  return (
    <div className="space-y-6 text-xs">
      <div className="fv-card grid grid-cols-1 gap-3 p-4 sm:grid-cols-2">
        <label className="space-y-1 font-semibold text-navy">
          <span>Filter by Integration Category</span>
          <select
            aria-label="Filter analytics by integration category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'All' | IntegrationCategory)}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          >
            <option value="All">All Ecosystem Categories</option>
            {INTEGRATION_CATEGORY_LIST.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Filter by Connection</span>
          <select
            aria-label="Filter analytics by connection"
            value={connectionFilter}
            onChange={(e) => setConnectionFilter(e.target.value)}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          >
            <option value="All">All Workspace Connections</option>
            {connections.map((c) => (
              <option key={c.id} value={c.id}>
                {c.connectionName}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="fv-card p-4">
          <span className="font-semibold text-navy-muted">Simulated Requests</span>
          <strong className="mt-1 block font-display text-2xl font-semibold text-navy">
            {analytics.totalRequests}
          </strong>
        </div>
        <div className="fv-card p-4">
          <span className="font-semibold text-success">Mock Success Rate</span>
          <strong className="mt-1 block font-display text-2xl font-semibold text-navy">
            {analytics.successRatePct}%
          </strong>
        </div>
        <div className="fv-card p-4">
          <span className="font-semibold text-navy-muted">Avg Latency (Sim)</span>
          <strong className="mt-1 block font-display text-2xl font-semibold text-navy">
            {analytics.avgLatencyMs}ms
          </strong>
        </div>
        <div className="fv-card p-4">
          <span className="font-semibold text-coral-deep">MCP Tool Tests</span>
          <strong className="mt-1 block font-display text-2xl font-semibold text-navy">
            {analytics.mcpCallsCount}
          </strong>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section aria-label="Mock integration request trend chart" className="fv-card p-5">
          <strong className="font-display text-base font-semibold text-navy">
            Simulated Request Volume &amp; Failures (Illustrative)
          </strong>
          <div className="mt-3 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.requestTrendSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--fv-line)" />
                <XAxis dataKey="label" tick={{ fill: 'var(--fv-navy)', fontSize: 11 }} />
                <YAxis tick={{ fill: 'var(--fv-navy)', fontSize: 11 }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar
                  dataKey="success"
                  name="Succeeded (Sim)"
                  fill="var(--fv-success)"
                  isAnimationActive={!reducedMotion}
                />
                <Bar
                  dataKey="failed"
                  name="Failed (Sim)"
                  fill="var(--fv-coral)"
                  isAnimationActive={!reducedMotion}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section aria-label="Connection health distribution chart" className="fv-card p-5">
          <strong className="font-display text-base font-semibold text-navy">
            Connection Health Distribution (Illustrative)
          </strong>
          <div className="mt-3 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={analytics.healthDistribution}
                  dataKey="value"
                  nameKey="label"
                  innerRadius={52}
                  outerRadius={88}
                  isAnimationActive={!reducedMotion}
                >
                  {analytics.healthDistribution.map((entry, idx) => (
                    <Cell key={entry.label} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={TOOLTIP_STYLE} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
}
