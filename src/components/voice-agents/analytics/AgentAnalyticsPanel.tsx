import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useReducedMotion } from '@/hooks';
import { mockVoiceAgentService } from '@/services/mockVoiceAgent.service';
import { useVoiceAgentsStore } from '@/stores/voiceAgents.store';
import type { VoiceAgent } from '@/types/voiceAgent.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

const TOOLTIP_STYLE = {
  backgroundColor: 'var(--fv-surface)',
  border: '1px solid var(--fv-line)',
  borderRadius: '12px',
  color: 'var(--fv-navy)',
  fontSize: '12px',
};

const OUTCOME_COLORS = ['var(--fv-success)', 'var(--fv-coral)', 'var(--fv-navy)'] as const;

interface AgentAnalyticsPanelProps {
  agent: VoiceAgent;
}

export function AgentAnalyticsPanel({ agent }: AgentAnalyticsPanelProps): JSX.Element {
  const reducedMotion = useReducedMotion();
  const testHistory = useVoiceAgentsStore((s) => s.testHistory);
  const [dateWindow, setDateWindow] = useState<'Last 7 days' | 'Last 30 days' | 'Today'>(
    'Last 7 days',
  );

  const filteredRuns = useMemo(() => {
    const base = testHistory.filter((t) => t.agentId === agent.id);
    if (dateWindow === 'Today') {
      return base.filter((t) => t.startedAt.includes('Today') || t.startedAt.includes('Just now'));
    }
    return base;
  }, [testHistory, agent.id, dateWindow]);

  const analytics = useMemo(
    () => mockVoiceAgentService.computeAnalytics(agent, filteredRuns),
    [agent, filteredRuns],
  );

  const animate = !reducedMotion;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-display text-xl font-semibold text-navy">
            Agent Performance Preview
          </h3>
          <StatusBadge tone="powder">Simulated Analytics</StatusBadge>
        </div>

        <select
          aria-label="Filter agent analytics date range"
          value={dateWindow}
          onChange={(e) =>
            setDateWindow(e.target.value as 'Last 7 days' | 'Last 30 days' | 'Today')
          }
          className="min-h-[36px] rounded-xl border border-navy/15 bg-frost px-3 text-xs font-semibold text-navy"
        >
          <option value="Today">Today</option>
          <option value="Last 7 days">Last 7 days</option>
          <option value="Last 30 days">Last 30 days</option>
        </select>
      </div>

      {/* Metrics Summary */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'Total Test Runs', value: String(analytics.totalConversations) },
          {
            label: 'Completed / Escalated / Failed',
            value: `${analytics.completedConversations} / ${analytics.escalatedConversations} / ${analytics.failedConversations}`,
          },
          {
            label: 'Avg Duration / Latency',
            value: `${analytics.avgDurationSec}s · ${analytics.avgLatencyMs}ms`,
          },
          {
            label: 'Tool Success / Approval Freq',
            value: `${analytics.toolSuccessRatePct}% · ${analytics.humanApprovalFrequencyPct}%`,
          },
        ].map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-navy/10 bg-frost/70 p-3.5">
            <span className="block text-[11px] font-bold text-navy-muted">{stat.label}</span>
            <strong className="mt-1 block font-display text-lg text-navy">{stat.value}</strong>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Conversation Volume & Outcome */}
        <div className="rounded-2xl border border-navy/10 bg-frost/60 p-4">
          <h4 className="text-xs font-bold uppercase tracking-wider text-navy-muted">
            Conversation Outcomes
          </h4>
          <div
            className="mt-3 h-[210px] w-full"
            role="img"
            aria-label="Agent conversation outcome chart"
          >
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={[...analytics.outcomeSeries]}
                  dataKey="count"
                  nameKey="outcome"
                  innerRadius={45}
                  outerRadius={70}
                  stroke="none"
                  isAnimationActive={animate}
                >
                  {analytics.outcomeSeries.map((entry, idx) => (
                    <Cell key={entry.outcome} fill={OUTCOME_COLORS[idx % OUTCOME_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Language & Tool Execution */}
        <div className="rounded-2xl border border-navy/10 bg-frost/60 p-4">
          <h4 className="text-xs font-bold uppercase tracking-wider text-navy-muted">
            Language &amp; Tool Status Breakdown
          </h4>
          <div className="mt-3 h-[210px] w-full" role="img" aria-label="Agent tool execution chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={[...analytics.toolUsageSeries]}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--fv-line)" vertical={false} />
                <XAxis dataKey="status" tick={{ fill: 'var(--fv-muted)', fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fill: 'var(--fv-muted)', fontSize: 11 }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar
                  dataKey="count"
                  name="Tool Events"
                  fill="var(--fv-navy)"
                  radius={[6, 6, 0, 0]}
                  isAnimationActive={animate}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Test Results */}
      <div className="rounded-2xl border border-navy/10 bg-surface p-4">
        <h4 className="text-sm font-bold text-navy">Recent Test Runs</h4>
        {filteredRuns.length === 0 ? (
          <p className="mt-2 text-xs text-navy-muted">
            No simulated test runs logged yet for this agent in the selected window.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {filteredRuns.slice(0, 6).map((run) => (
              <li
                key={run.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-navy/10 bg-frost/60 px-3 py-2 text-xs"
              >
                <div>
                  <strong className="text-navy">{run.scenarioTitle}</strong>
                  <span className="ml-2 text-navy-muted">
                    ({run.language} · {run.startedAt})
                  </span>
                  <p className="text-[11px] text-navy-muted">{run.operationalOutcome}</p>
                </div>
                <StatusBadge
                  tone={
                    run.status === 'Completed'
                      ? 'success'
                      : run.status === 'Failed'
                        ? 'coral'
                        : 'powder'
                  }
                >
                  {run.status}
                </StatusBadge>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
