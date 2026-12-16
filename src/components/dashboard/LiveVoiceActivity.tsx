import { useMemo, useState } from 'react';
import { PhoneCall } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CALL_STATUSES } from '@/data/conversations.mock';
import { useReducedMotion } from '@/hooks';
import { getDateRangeMultiplier } from '@/services/mockDashboard.service';
import { useDashboardStore } from '@/stores/dashboard.store';
import type { CallStatus, VoiceConversationRecord } from '@/types/conversation.types';
import { Waveform } from '@/components/LiveCall/Waveform';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { cn } from '@/lib/utils';
import { DashboardEmptyState } from './DashboardEmptyState';

interface LiveVoiceActivityProps {
  workspaceId: string;
  onSelectConversation: (conversation: VoiceConversationRecord) => void;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function LiveVoiceActivity({
  workspaceId,
  onSelectConversation,
}: LiveVoiceActivityProps): JSX.Element {
  const reducedMotion = useReducedMotion();
  const conversations = useDashboardStore((s) => s.conversations);
  const dateRange = useDashboardStore((s) => s.dateRange);
  const regionFilter = useDashboardStore((s) => s.regionFilter);
  const selectedConversationId = useDashboardStore((s) => s.selectedConversationId);

  const [statusFilter, setStatusFilter] = useState<'All' | CallStatus>('All');

  const filteredCalls = useMemo(() => {
    const { dayBuckets } = getDateRangeMultiplier(dateRange);
    return conversations.filter(
      (c) =>
        c.workspaceId === workspaceId &&
        (regionFilter === 'All Regions' || c.region === regionFilter) &&
        (dateRange === 'Last 7 days' || dateRange === 'Last 30 days' || dateRange === 'Custom range'
          ? true
          : dayBuckets.includes(c.dayBucket)) &&
        (statusFilter === 'All' || c.status === statusFilter),
    );
  }, [conversations, workspaceId, regionFilter, dateRange, statusFilter]);

  return (
    <section aria-label="Live voice activity monitor" className="fv-card flex flex-col gap-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-xl font-semibold text-navy">Live Voice Activity</h2>
            <StatusBadge tone="coral">Simulated Calls</StatusBadge>
          </div>
          <p className="mt-1 text-xs text-navy-muted">
            Real-time-style preview of multilingual calls with drivers, depots, and customers.
          </p>
        </div>

        <Link
          to="/app/live-calls"
          className="text-xs font-bold text-navy hover:text-coral-deep hover:underline"
        >
          Open Live Calls →
        </Link>
      </div>

      <div
        role="group"
        aria-label="Filter calls by status"
        className="flex flex-wrap items-center gap-1.5"
      >
        {(['All', ...CALL_STATUSES] as const).map((status) => {
          const active = statusFilter === status;
          return (
            <button
              key={status}
              type="button"
              aria-pressed={active}
              onClick={() => setStatusFilter(status)}
              className={cn(
                'min-h-[30px] rounded-full border px-2.5 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral',
                active
                  ? 'border-navy bg-navy text-frost'
                  : 'border-navy/15 bg-frost/70 text-navy-muted hover:text-navy',
              )}
            >
              {status}
            </button>
          );
        })}
      </div>

      {filteredCalls.length === 0 ? (
        <DashboardEmptyState
          title="No simulated conversations match"
          description="Adjust the status, region, or date range filters to inspect simulated voice calls."
          onResetFilters={() => setStatusFilter('All')}
        />
      ) : (
        <div className="max-h-[450px] space-y-2.5 overflow-y-auto pr-1">
          {filteredCalls.map((call) => {
            const isLive =
              call.status === 'Ringing' ||
              call.status === 'Connected' ||
              call.status === 'In progress';
            const isSelected = selectedConversationId === call.id;
            return (
              <button
                key={call.id}
                type="button"
                onClick={() => onSelectConversation(call)}
                aria-label={`Inspect call with ${call.participantName}`}
                className={cn(
                  'w-full rounded-2xl border p-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral',
                  isSelected
                    ? 'border-coral bg-powder-soft/50'
                    : 'border-navy/10 bg-frost/70 hover:border-navy/25 hover:bg-powder-soft/30',
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-navy text-frost">
                      <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <div>
                      <strong className="block text-sm font-bold text-navy">
                        {call.participantName}
                      </strong>
                      <span className="block text-[11px] text-navy-muted">
                        {call.voiceAgentName} · {call.language} · {call.purpose}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-navy">
                      {formatDuration(call.durationSec)}
                    </span>
                    <StatusBadge
                      tone={
                        call.status === 'Failed' || call.status === 'Escalated'
                          ? 'coral'
                          : call.status === 'Completed'
                            ? 'success'
                            : 'powder'
                      }
                    >
                      {call.status}
                    </StatusBadge>
                  </div>
                </div>

                {isLive ? (
                  <div className="mt-1">
                    <Waveform active={true} reducedMotion={reducedMotion} />
                  </div>
                ) : null}

                <p className="mt-2 text-xs text-navy-muted">
                  <strong className="text-navy">Outcome:</strong> {call.operationalOutcome}
                </p>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
