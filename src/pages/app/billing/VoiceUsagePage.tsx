import { useMemo, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useUsageMetrics } from '@/hooks/useUsageMetrics';
import { useConversationsStore } from '@/stores/conversations.store';
import { useVoiceAgentsStore } from '@/stores/voiceAgents.store';
import type { CallDirection } from '@/types/call.types';
import type { VoiceLanguage } from '@/types/onboarding.types';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';

export default function VoiceUsagePage(): JSX.Element {
  const { activeWorkspace, usageSummary } = useUsageMetrics();
  const calls = useConversationsStore((s) => s.calls);
  const agents = useVoiceAgentsStore((s) => s.agents);

  const [agentFilter, setAgentFilter] = useState('All');
  const [langFilter, setLangFilter] = useState<'All' | VoiceLanguage>('All');
  const [directionFilter, setDirectionFilter] = useState<'All' | CallDirection>('All');

  const wsAgents = useMemo(
    () => agents.filter((a) => a.workspaceId === activeWorkspace.id),
    [agents, activeWorkspace.id],
  );

  // Deduplicate by conversation id so the same call is never double-counted
  const filteredCalls = useMemo(() => {
    const seen = new Set<string>();
    return calls.filter((c) => {
      if (c.workspaceId !== activeWorkspace.id) return false;
      if (seen.has(c.id)) return false;
      seen.add(c.id);
      if (agentFilter !== 'All' && c.agentId !== agentFilter) return false;
      if (langFilter !== 'All' && c.language !== langFilter) return false;
      if (directionFilter !== 'All' && c.direction !== directionFilter) return false;
      return true;
    });
  }, [calls, activeWorkspace.id, agentFilter, langFilter, directionFilter]);

  const breakdown = useMemo(() => {
    const inboundSec = filteredCalls
      .filter((c) => c.direction === 'Inbound')
      .reduce((s, c) => s + c.durationSec, 0);
    const outboundSec = filteredCalls
      .filter((c) => c.direction === 'Outbound')
      .reduce((s, c) => s + c.durationSec, 0);
    const browserSec = filteredCalls
      .filter((c) => c.direction === 'Browser simulation')
      .reduce((s, c) => s + c.durationSec, 0);
    const completed = filteredCalls.filter((c) => c.status === 'Completed').length;
    const totalSec = inboundSec + outboundSec + browserSec;
    const avgSec = filteredCalls.length > 0 ? Math.round(totalSec / filteredCalls.length) : 0;

    return {
      inboundMins: Math.round(inboundSec / 60),
      outboundMins: Math.round(outboundSec / 60),
      browserMins: Math.round(browserSec / 60),
      completed,
      avgSec,
    };
  }, [filteredCalls]);

  return (
    <PageContainer className="max-w-[1440px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Voice Telephony & Audio`}
        title="Voice AI Usage Analytics"
        description="Consolidated voice call minutes, Speech-to-Text, Text-to-Speech characters, and Conversation History duration reconciliation (zero double counting)."
        badgeLabel="Connected to Conversation History"
        badgeTone="powder"
        actions={
          <Link
            to="/app/billing/usage"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All Usage Metrics
          </Link>
        }
      />

      <div className="fv-card grid grid-cols-1 gap-3 p-4 text-xs sm:grid-cols-3">
        <select
          aria-label="Filter voice usage by agent"
          value={agentFilter}
          onChange={(e) => setAgentFilter(e.target.value)}
          className="rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 font-semibold text-navy"
        >
          <option value="All">All Voice Agents</option>
          {wsAgents.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter voice usage by language"
          value={langFilter}
          onChange={(e) => setLangFilter(e.target.value as 'All' | VoiceLanguage)}
          className="rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 font-semibold text-navy"
        >
          <option value="All">All Languages</option>
          {(['English', 'Tamil', 'Hindi', 'Kannada'] as const).map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter voice usage by direction"
          value={directionFilter}
          onChange={(e) => setDirectionFilter(e.target.value as 'All' | CallDirection)}
          className="rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 font-semibold text-navy"
        >
          <option value="All">All Directions</option>
          <option value="Inbound">Inbound</option>
          <option value="Outbound">Outbound</option>
          <option value="Browser simulation">Browser simulation</option>
        </select>
      </div>

      <section className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
        {[
          {
            label: 'Metered Voice Minutes',
            val: `${usageSummary.metrics.voice_call_minutes.consumedQuantity.toLocaleString()} min`,
          },
          {
            label: 'STT Processing Minutes',
            val: `${usageSummary.metrics.stt_minutes.consumedQuantity.toLocaleString()} min`,
          },
          {
            label: 'TTS Characters',
            val: usageSummary.metrics.tts_characters.consumedQuantity.toLocaleString(),
          },
          { label: 'Avg Sample Call Duration', val: `${breakdown.avgSec} sec` },
          {
            label: 'Inbound / Outbound (Sample)',
            val: `${breakdown.inboundMins}m / ${breakdown.outboundMins}m`,
          },
          { label: 'Browser Sim Sessions', val: `${breakdown.browserMins} min (Waived test)` },
          { label: 'Completed Conversations', val: String(breakdown.completed) },
          {
            label: 'Total Conversations Metered',
            val: usageSummary.metrics.voice_conversations.consumedQuantity.toLocaleString(),
          },
        ].map((item) => (
          <div key={item.label} className="fv-card p-4">
            <span className="text-[11px] text-navy-muted">{item.label}</span>
            <strong className="mt-1 block font-display text-lg font-bold text-navy">
              {item.val}
            </strong>
          </div>
        ))}
      </section>

      {filteredCalls.length === 0 ? (
        <EmptyState
          title="No sample calls match filter"
          description="Widen agent, language, or direction filters."
        />
      ) : (
        <div className="fv-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-navy/10 bg-frost/75 text-[11px] uppercase tracking-wider text-navy-muted">
                  <th className="px-4 py-2.5 font-semibold">Call ID</th>
                  <th className="px-4 py-2.5 font-semibold">Agent</th>
                  <th className="px-4 py-2.5 font-semibold">Direction &amp; Language</th>
                  <th className="px-4 py-2.5 font-semibold">Purpose</th>
                  <th className="px-4 py-2.5 font-semibold">Duration</th>
                  <th className="px-4 py-2.5 font-semibold">Billing Classification</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy/10">
                {filteredCalls.map((c) => (
                  <tr key={c.id} className="hover:bg-frost/50">
                    <td className="px-4 py-2.5 font-mono font-semibold text-navy">{c.id}</td>
                    <td className="px-4 py-2.5 text-navy">{c.agentName}</td>
                    <td className="px-4 py-2.5 text-navy">
                      {c.direction} · {c.language}
                    </td>
                    <td className="px-4 py-2.5 text-navy-muted">{c.purpose}</td>
                    <td className="px-4 py-2.5 font-mono text-navy">{c.durationSec}s</td>
                    <td className="px-4 py-2.5 font-semibold text-navy">
                      {c.direction === 'Browser simulation'
                        ? 'Non-Billable Test'
                        : 'Billable Preview'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </PageContainer>
  );
}
