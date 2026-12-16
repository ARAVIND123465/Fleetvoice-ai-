import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { CALL_PURPOSES } from '@/data/conversations.mock';
import { useCallSimulation } from '@/hooks';
import { isActiveLiveStatus } from '@/services/mockConversation.service';
import { useConversationsStore } from '@/stores/conversations.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import type { LiveCallStatus } from '@/types/call.types';
import type { CallPurpose } from '@/types/conversation.types';
import type { VoiceLanguage } from '@/types/onboarding.types';
import { ActiveCallList } from './ActiveCallList';
import { CallKPICard } from './CallKPICard';
import { LiveConversationPanel } from './LiveConversationPanel';
import { SimulationControls } from './SimulationControls';

const LIVE_STATUS_OPTIONS: ReadonlyArray<'All' | LiveCallStatus> = [
  'All',
  'Queued',
  'Ringing',
  'Connected',
  'In progress',
  'On hold',
  'Human takeover requested',
  'Transferred',
  'Completed',
  'Failed',
  'Cancelled',
];

export function LiveCallDashboard(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  useCallSimulation(activeWorkspace.id);

  const calls = useConversationsStore((s) => s.calls);
  const selectedLiveCallId = useConversationsStore((s) => s.selectedLiveCallId);
  const selectLiveCall = useConversationsStore((s) => s.selectLiveCall);
  const startDemoCall = useConversationsStore((s) => s.startDemoCall);

  const [query, setQuery] = useState('');
  const [agentFilter, setAgentFilter] = useState('All');
  const [languageFilter, setLanguageFilter] = useState<'All' | VoiceLanguage>('All');
  const [purposeFilter, setPurposeFilter] = useState<'All' | CallPurpose>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | LiveCallStatus>('All');

  const workspaceCalls = useMemo(
    () => calls.filter((c) => c.workspaceId === activeWorkspace.id),
    [calls, activeWorkspace.id],
  );

  const uniqueAgents = useMemo(
    () => Array.from(new Set(workspaceCalls.map((c) => c.agentName))),
    [workspaceCalls],
  );

  const filteredCalls = useMemo(() => {
    const q = query.trim().toLowerCase();
    return workspaceCalls.filter((c) => {
      if (agentFilter !== 'All' && c.agentName !== agentFilter) return false;
      if (languageFilter !== 'All' && c.language !== languageFilter) return false;
      if (purposeFilter !== 'All' && c.purpose !== purposeFilter) return false;
      if (statusFilter !== 'All' && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        c.id.toLowerCase().includes(q) ||
        c.callerName.toLowerCase().includes(q) ||
        c.relatedShipmentId.toLowerCase().includes(q) ||
        c.agentName.toLowerCase().includes(q)
      );
    });
  }, [workspaceCalls, query, agentFilter, languageFilter, purposeFilter, statusFilter]);

  const metrics = useMemo(() => {
    const total = workspaceCalls.length;
    const active = workspaceCalls.filter(
      (c) =>
        c.status === 'Connected' ||
        c.status === 'In progress' ||
        c.status === 'On hold' ||
        c.status === 'Transferred' ||
        c.status === 'Human takeover requested',
    ).length;
    const waiting = workspaceCalls.filter(
      (c) => c.status === 'Queued' || c.status === 'Ringing',
    ).length;
    const completed = workspaceCalls.filter((c) => c.status === 'Completed').length;
    const escalated = workspaceCalls.filter((c) => c.metadata.escalationIndicator).length;
    const failed = workspaceCalls.filter((c) => c.status === 'Failed').length;
    const takeoverRequests = workspaceCalls.filter(
      (c) =>
        c.status === 'Human takeover requested' || c.escalation.status === 'Takeover Requested',
    ).length;
    const avgDurationSec =
      total > 0 ? Math.round(workspaceCalls.reduce((s, c) => s + c.durationSec, 0) / total) : 0;
    const avgLatencyMs =
      total > 0
        ? Math.round(workspaceCalls.reduce((s, c) => s + c.metadata.simulatedLatencyMs, 0) / total)
        : 0;

    return {
      active,
      waiting,
      completed,
      escalated,
      failed,
      takeoverRequests,
      avgDurationSec,
      avgLatencyMs,
    };
  }, [workspaceCalls]);

  const activeCallSelection =
    filteredCalls.find((c) => c.id === selectedLiveCallId) ??
    filteredCalls.find((c) => isActiveLiveStatus(c.status)) ??
    filteredCalls[0] ??
    null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SimulationControls
          onStartDemoCall={() =>
            startDemoCall({
              workspaceId: activeWorkspace.id,
              scenarioKey: 'vehicle-breakdown',
            })
          }
        />
      </div>

      {/* 8 Derived Call KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">
        <CallKPICard
          label="Active calls"
          value={metrics.active}
          sublabel="Live connected threads"
          tone="success"
        />
        <CallKPICard
          label="Calls waiting"
          value={metrics.waiting}
          sublabel="Queued or ringing"
          tone="powder"
        />
        <CallKPICard
          label="Completed today"
          value={metrics.completed}
          sublabel="Closed simulated calls"
          tone="navy"
        />
        <CallKPICard
          label="Escalated calls"
          value={metrics.escalated}
          sublabel="Flagged exceptions"
          tone="coral"
        />
        <CallKPICard
          label="Failed calls"
          value={metrics.failed}
          sublabel="Retry/tool failures"
          tone="coral"
        />
        <CallKPICard
          label="Avg duration"
          value={`${metrics.avgDurationSec}s`}
          sublabel="Across workspace calls"
        />
        <CallKPICard
          label="Avg sim latency"
          value={`${metrics.avgLatencyMs}ms`}
          sublabel="Simulated response time"
        />
        <CallKPICard
          label="Takeover requests"
          value={metrics.takeoverRequests}
          sublabel="Pending dispatcher pickup"
          tone="coral"
        />
      </div>

      {/* Filters */}
      <div className="fv-card flex flex-wrap items-center gap-2.5 p-3.5">
        <div className="relative min-w-[200px] flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-navy-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search live calls"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search ID, driver, customer, shipment…"
            className="min-h-[36px] w-full rounded-xl border border-navy/15 bg-frost pl-8 pr-3 text-xs text-navy"
          />
        </div>

        <select
          aria-label="Filter calls by agent"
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
          aria-label="Filter calls by language"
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

        <select
          aria-label="Filter calls by purpose"
          value={purposeFilter}
          onChange={(e) => setPurposeFilter(e.target.value as 'All' | CallPurpose)}
          className="min-h-[36px] rounded-xl border border-navy/15 bg-frost px-3 text-xs font-semibold text-navy"
        >
          <option value="All">All Purposes</option>
          {CALL_PURPOSES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter calls by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'All' | LiveCallStatus)}
          className="min-h-[36px] rounded-xl border border-navy/15 bg-frost px-3 text-xs font-semibold text-navy"
        >
          {LIVE_STATUS_OPTIONS.map((st) => (
            <option key={st} value={st}>
              {st === 'All' ? 'All Statuses' : st}
            </option>
          ))}
        </select>
      </div>

      {/* Split Monitoring Layout */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_1.15fr] xl:items-start">
        <div className="fv-card p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-navy">
              Active &amp; Recent Calls ({filteredCalls.length})
            </h2>
          </div>
          <ActiveCallList
            calls={filteredCalls}
            selectedCallId={activeCallSelection?.id ?? null}
            onSelectCall={selectLiveCall}
            onResetFilters={() => {
              setQuery('');
              setAgentFilter('All');
              setLanguageFilter('All');
              setPurposeFilter('All');
              setStatusFilter('All');
            }}
          />
        </div>

        <div className="xl:sticky xl:top-20">
          <LiveConversationPanel call={activeCallSelection} />
        </div>
      </div>
    </div>
  );
}
