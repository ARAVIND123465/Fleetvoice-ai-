import { useMemo, useState } from 'react';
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
import { useConversationAnalytics, useReducedMotion } from '@/hooks';
import type { VoiceCall } from '@/types/call.types';
import type { VoiceLanguage } from '@/types/onboarding.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

const TOOLTIP_STYLE = {
  backgroundColor: 'var(--fv-surface)',
  border: '1px solid var(--fv-line)',
  borderRadius: '12px',
  color: 'var(--fv-navy)',
  fontSize: '12px',
};

const PIE_COLORS = [
  'var(--fv-navy)',
  'var(--fv-coral)',
  'var(--fv-powder-deep)',
  'var(--fv-success)',
] as const;

interface ConversationAnalyticsProps {
  calls: ReadonlyArray<VoiceCall>;
}

export function ConversationAnalytics({ calls }: ConversationAnalyticsProps): JSX.Element {
  const reducedMotion = useReducedMotion();
  const [dateFilter, setDateFilter] = useState('All');
  const [agentFilter, setAgentFilter] = useState('All');
  const [languageFilter, setLanguageFilter] = useState<'All' | VoiceLanguage>('All');

  const uniqueAgents = useMemo(() => Array.from(new Set(calls.map((c) => c.agentName))), [calls]);

  const summary = useConversationAnalytics({
    calls,
    dateFilter,
    agentFilter,
    languageFilter,
  });

  const animate = !reducedMotion;

  return (
    <div className="space-y-6">
      <div className="fv-card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <strong className="text-sm font-bold text-navy">Analytics Scope</strong>
          <StatusBadge tone="powder">Derived From Workspace Fixtures</StatusBadge>
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            aria-label="Filter analytics by date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="min-h-[36px] rounded-xl border border-navy/15 bg-frost px-3 text-xs font-semibold text-navy"
          >
            <option value="All">All Dates</option>
            <option value="2026-12-16">Dec 16, 2026</option>
            <option value="2026-12-15">Dec 15, 2026</option>
          </select>

          <select
            aria-label="Filter analytics by agent"
            value={agentFilter}
            onChange={(e) => setAgentFilter(e.target.value)}
            className="min-h-[36px] rounded-xl border border-navy/15 bg-frost px-3 text-xs font-semibold text-navy"
          >
            <option value="All">All Agents</option>
            {uniqueAgents.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter analytics by language"
            value={languageFilter}
            onChange={(e) => setLanguageFilter(e.target.value as 'All' | VoiceLanguage)}
            className="min-h-[36px] rounded-xl border border-navy/15 bg-frost px-3 text-xs font-semibold text-navy"
          >
            <option value="All">All Languages</option>
            {(['English', 'Tamil', 'Hindi', 'Kannada'] as const).map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* All 10 Derived KPI Metrics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          { label: 'Total conversations', value: summary.totalConversations },
          { label: 'Active conversations', value: summary.activeConversations },
          { label: 'Completed conversations', value: summary.completedConversations },
          { label: 'Failed conversations', value: summary.failedConversations },
          { label: 'AI resolution rate', value: `${summary.aiResolutionRatePct}%` },
          { label: 'Human escalation rate', value: `${summary.humanEscalationRatePct}%` },
          { label: 'Avg call duration', value: `${summary.avgDurationSec}s` },
          { label: 'Avg simulated latency', value: `${summary.avgLatencyMs}ms` },
          { label: 'Tool execution success', value: `${summary.toolSuccessRatePct}%` },
          { label: 'Approval frequency', value: `${summary.approvalFrequencyPct}%` },
        ].map((kpi) => (
          <div key={kpi.label} className="fv-card p-3.5">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-navy-muted">
              {kpi.label}
            </span>
            <strong className="mt-1 block font-display text-xl text-navy">{kpi.value}</strong>
          </div>
        ))}
      </div>

      {/* 8 Interactive Charts */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="fv-card p-4">
          <h3 className="text-sm font-bold text-navy">Daily Conversation Volume</h3>
          <div
            className="mt-3 h-[210px] w-full"
            role="img"
            aria-label="Daily conversation volume chart"
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={[...summary.dailyVolumeSeries]}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--fv-line)" vertical={false} />
                <XAxis dataKey="date" tick={{ fill: 'var(--fv-muted)', fontSize: 11 }} />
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
                  dataKey="resolvedByAi"
                  name="Resolved by AI"
                  fill="var(--fv-success)"
                  radius={[6, 6, 0, 0]}
                  isAnimationActive={animate}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="fv-card p-4">
          <h3 className="text-sm font-bold text-navy">Conversation Outcomes &amp; Directions</h3>
          <div
            className="mt-3 grid h-[210px] grid-cols-2 gap-2"
            role="img"
            aria-label="Conversation outcomes and direction breakdown"
          >
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={[...summary.outcomeSeries]}
                  dataKey="count"
                  nameKey="outcome"
                  innerRadius={35}
                  outerRadius={62}
                  stroke="none"
                  isAnimationActive={animate}
                >
                  {summary.outcomeSeries.map((o, idx) => (
                    <Cell key={o.outcome} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={TOOLTIP_STYLE} />
              </PieChart>
            </ResponsiveContainer>

            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={[...summary.directionSeries]}>
                <XAxis dataKey="direction" tick={{ fill: 'var(--fv-muted)', fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fill: 'var(--fv-muted)', fontSize: 10 }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar
                  dataKey="count"
                  name="Calls"
                  fill="var(--fv-powder-deep)"
                  radius={[5, 5, 0, 0]}
                  isAnimationActive={animate}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="fv-card p-4">
          <h3 className="text-sm font-bold text-navy">Language &amp; Purpose Distribution</h3>
          <div
            className="mt-3 grid h-[210px] grid-cols-2 gap-2"
            role="img"
            aria-label="Language and call purpose distribution charts"
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={[...summary.languageSeries]}>
                <XAxis dataKey="language" tick={{ fill: 'var(--fv-muted)', fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fill: 'var(--fv-muted)', fontSize: 10 }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar
                  dataKey="count"
                  name="Language"
                  fill="var(--fv-coral)"
                  radius={[5, 5, 0, 0]}
                  isAnimationActive={animate}
                />
              </BarChart>
            </ResponsiveContainer>

            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={[...summary.purposeSeries]}>
                <XAxis dataKey="purpose" tick={{ fill: 'var(--fv-muted)', fontSize: 9 }} />
                <YAxis allowDecimals={false} tick={{ fill: 'var(--fv-muted)', fontSize: 10 }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar
                  dataKey="count"
                  name="Purpose"
                  fill="var(--fv-navy)"
                  radius={[5, 5, 0, 0]}
                  isAnimationActive={animate}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="fv-card p-4">
          <h3 className="text-sm font-bold text-navy">Agent Performance Comparison</h3>
          <div
            className="mt-3 h-[210px] w-full"
            role="img"
            aria-label="Agent performance comparison chart"
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={[...summary.agentPerformanceSeries]}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--fv-line)" vertical={false} />
                <XAxis dataKey="agent" tick={{ fill: 'var(--fv-muted)', fontSize: 10 }} />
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

        <div className="fv-card p-4">
          <h3 className="text-sm font-bold text-navy">Escalation Trends</h3>
          <div
            className="mt-3 h-[210px] w-full"
            role="img"
            aria-label="Escalation trends area chart"
          >
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={[...summary.escalationTrendSeries]}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--fv-line)" vertical={false} />
                <XAxis dataKey="period" tick={{ fill: 'var(--fv-muted)', fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fill: 'var(--fv-muted)', fontSize: 11 }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Area
                  type="monotone"
                  dataKey="escalated"
                  name="Escalated Calls"
                  stroke="var(--fv-coral)"
                  fill="var(--fv-coral-soft)"
                  isAnimationActive={animate}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="fv-card p-4">
          <h3 className="text-sm font-bold text-navy">Average Duration Trends (sec)</h3>
          <div
            className="mt-3 h-[210px] w-full"
            role="img"
            aria-label="Average call duration trend line chart"
          >
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={[...summary.escalationTrendSeries]}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--fv-line)" vertical={false} />
                <XAxis dataKey="period" tick={{ fill: 'var(--fv-muted)', fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fill: 'var(--fv-muted)', fontSize: 11 }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Line
                  type="monotone"
                  dataKey="avgDurationSec"
                  name="Avg Duration (s)"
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
    </div>
  );
}
