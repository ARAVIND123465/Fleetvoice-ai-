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
import { deriveWorkflowAnalytics } from '@/services/mockWorkflow.service';
import type { Workflow, WorkflowCategory } from '@/types/workflow.types';
import type { WorkflowExecution } from '@/types/workflowExecution.types';

const CATEGORIES: ReadonlyArray<'All' | WorkflowCategory> = [
  'All',
  'Breakdown Recovery',
  'Shipment Delay',
  'Driver Check-In',
  'Warehouse Coordination',
  'Customer ETA',
  'Delivery Confirmation',
  'Cargo & Damage',
  'Compliance & Maintenance',
  'Approval & Escalation',
  'Custom',
];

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

interface WorkflowAnalyticsPanelProps {
  workflows: ReadonlyArray<Workflow>;
  executions: ReadonlyArray<WorkflowExecution>;
}

export default function WorkflowAnalyticsPanel({
  workflows,
  executions,
}: WorkflowAnalyticsPanelProps): JSX.Element {
  const reducedMotion = useReducedMotion();
  const [workflowFilter, setWorkflowFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState<'All' | WorkflowCategory>('All');

  const analytics = useMemo(
    () =>
      deriveWorkflowAnalytics({
        workflows,
        executions,
        workflowFilter,
        categoryFilter,
      }),
    [workflows, executions, workflowFilter, categoryFilter],
  );

  return (
    <div className="space-y-6 text-xs">
      <div className="fv-card grid grid-cols-1 gap-3 p-4 sm:grid-cols-2">
        <label className="space-y-1 font-semibold text-navy">
          <span>Filter by Workflow</span>
          <select
            aria-label="Filter workflow analytics by workflow"
            value={workflowFilter}
            onChange={(e) => setWorkflowFilter(e.target.value)}
            className="w-full rounded-xl border border-navy/15 bg-frost/60 px-3 py-2 text-navy"
          >
            <option value="All">All Workspace Workflows</option>
            {workflows.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Filter by Category</span>
          <select
            aria-label="Filter workflow analytics by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'All' | WorkflowCategory)}
            className="w-full rounded-xl border border-navy/15 bg-frost/60 px-3 py-2 text-navy"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div className="fv-card p-4">
          <span className="font-bold uppercase text-navy-muted">Sim Executions</span>
          <strong className="mt-1 block font-display text-2xl font-semibold text-navy">
            {analytics.totalExecutions}
          </strong>
        </div>
        <div className="fv-card p-4">
          <span className="font-bold uppercase text-navy-muted">Success Rate</span>
          <strong className="mt-1 block font-display text-2xl font-semibold text-navy">
            {analytics.successRatePct}%
          </strong>
        </div>
        <div className="fv-card p-4">
          <span className="font-bold uppercase text-navy-muted">Avg Duration</span>
          <strong className="mt-1 block font-display text-2xl font-semibold text-navy">
            {analytics.avgDurationMs}ms
          </strong>
        </div>
        <div className="fv-card p-4">
          <span className="font-bold uppercase text-navy-muted">Approval Freq</span>
          <strong className="mt-1 block font-display text-2xl font-semibold text-coral-ink">
            {analytics.approvalFrequencyPct}%
          </strong>
        </div>
        <div className="fv-card p-4">
          <span className="font-bold uppercase text-navy-muted">Retry Freq</span>
          <strong className="mt-1 block font-display text-2xl font-semibold text-navy">
            {analytics.retryFrequencyPct}%
          </strong>
        </div>
        <div className="fv-card p-4">
          <span className="font-bold uppercase text-navy-muted">Auto-Completed</span>
          <strong className="mt-1 block font-display text-2xl font-semibold text-navy">
            {analytics.automatedCompletionRatePct}%
          </strong>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="fv-card p-5" aria-label="Execution volume success vs failures">
          <h2 className="font-display text-lg font-semibold text-navy">
            Execution Volume &amp; Outcomes (Illustrative)
          </h2>
          <div className="mt-3 h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.volumeSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--fv-line)" />
                <XAxis dataKey="name" stroke="var(--fv-muted)" fontSize={11} />
                <YAxis allowDecimals={false} stroke="var(--fv-muted)" fontSize={11} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar
                  dataKey="success"
                  fill="var(--fv-success)"
                  radius={[6, 6, 0, 0]}
                  isAnimationActive={!reducedMotion}
                />
                <Bar
                  dataKey="failed"
                  fill="var(--fv-coral)"
                  radius={[6, 6, 0, 0]}
                  isAnimationActive={!reducedMotion}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="fv-card p-5" aria-label="Workflow category distribution chart">
          <h2 className="font-display text-lg font-semibold text-navy">
            Workflow Categories (Illustrative)
          </h2>
          <div className="mt-3 h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={analytics.categorySeries}
                  dataKey="count"
                  nameKey="category"
                  innerRadius={52}
                  outerRadius={86}
                  isAnimationActive={!reducedMotion}
                >
                  {analytics.categorySeries.map((c, idx) => (
                    <Cell key={c.category} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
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
