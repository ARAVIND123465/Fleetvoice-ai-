import { useMemo } from 'react';
import { useAnalyticsMetrics } from '@/hooks/useAnalyticsMetrics';
import { useConversationsStore } from '@/stores/conversations.store';
import { useVoiceAgentsStore } from '@/stores/voiceAgents.store';
import { ConversationAnalytics } from '@/components/conversations/analytics/ConversationAnalytics';
import { PageContainer } from '@/components/shared/PageContainer';
import { AnalyticsDataTable } from '@/components/analytics/dashboard/AnalyticsDataTable';
import { AnalyticsHeader } from '@/components/analytics/dashboard/AnalyticsHeader';
import { AnalyticsKPICard } from '@/components/analytics/dashboard/AnalyticsKPICard';

export default function VoiceAnalyticsPage(): JSX.Element {
  const { activeWorkspace, summary } = useAnalyticsMetrics();
  const calls = useConversationsStore((s) => s.calls);
  const agents = useVoiceAgentsStore((s) => s.agents);

  const wsCalls = useMemo(
    () => calls.filter((c) => c.workspaceId === activeWorkspace.id),
    [calls, activeWorkspace.id],
  );
  const wsAgents = useMemo(
    () => agents.filter((a) => a.workspaceId === activeWorkspace.id),
    [agents, activeWorkspace.id],
  );

  const agentRows = useMemo(
    () =>
      wsAgents.map((a) => {
        const agentCalls = wsCalls.filter((c) => c.agentId === a.id);
        const completed = agentCalls.filter((c) => c.status === 'Completed');
        const resolved = completed.filter((c) => c.resolutionOutcome === 'Resolved by AI');
        const pct =
          completed.length > 0
            ? `${Math.round((resolved.length / completed.length) * 100)}%`
            : 'Unavailable';
        return {
          id: a.id,
          cells: [
            a.name,
            a.category,
            String(agentCalls.length),
            String(completed.length),
            pct,
            a.status,
          ],
          linkTo: `/app/voice-agents/${a.id}`,
        };
      }),
    [wsAgents, wsCalls],
  );

  return (
    <PageContainer className="max-w-[1440px] space-y-6">
      <AnalyticsHeader
        organizationName={activeWorkspace.organizationName}
        title="Voice AI Performance Analytics"
        description="Multilingual agent resolution share (computed strictly from completed conversations with verified mock resolution outcomes), tool execution health, and language split."
        activePath="/app/analytics/voice-agents"
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <AnalyticsKPICard metric={summary.metrics.totalVoiceConversations} />
        <AnalyticsKPICard metric={summary.metrics.aiResolutionRate} />
        <AnalyticsKPICard metric={summary.metrics.humanEscalationRate} />
        <AnalyticsKPICard metric={summary.metrics.estimatedOperationalTimeSavings} />
      </div>

      <ConversationAnalytics calls={wsCalls} />

      <AnalyticsDataTable
        title="Voice Agent Studio Comparison"
        headers={['Voice Agent', 'Category', 'Calls', 'Completed', 'AI Resolution', 'Status']}
        rows={agentRows}
      />
    </PageContainer>
  );
}
