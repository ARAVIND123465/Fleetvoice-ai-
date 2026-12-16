import { Download, Search } from 'lucide-react';
import type { CallDirection, LiveCallStatus, ResolutionOutcome } from '@/types/call.types';
import type { VoiceLanguage } from '@/types/onboarding.types';
import { buttonVariants } from '@/components/ui/buttonVariants';
import { cn } from '@/lib/utils';

const STATUS_OPTS: ReadonlyArray<'All' | LiveCallStatus> = [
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

const OUTCOME_OPTS: ReadonlyArray<'All' | ResolutionOutcome> = [
  'All',
  'Resolved by AI',
  'Human assisted',
  'Escalated',
  'Pending approval',
  'Unresolved',
  'Failed',
];

interface ConversationFiltersProps {
  query: string;
  dateFilter: 'All' | '2026-12-16' | '2026-12-15';
  agentFilter: string;
  languageFilter: 'All' | VoiceLanguage;
  directionFilter: 'All' | CallDirection;
  statusFilter: 'All' | LiveCallStatus;
  outcomeFilter: 'All' | ResolutionOutcome;
  uniqueAgents: ReadonlyArray<string>;
  onQueryChange: (v: string) => void;
  onDateChange: (v: 'All' | '2026-12-16' | '2026-12-15') => void;
  onAgentChange: (v: string) => void;
  onLanguageChange: (v: 'All' | VoiceLanguage) => void;
  onDirectionChange: (v: 'All' | CallDirection) => void;
  onStatusChange: (v: 'All' | LiveCallStatus) => void;
  onOutcomeChange: (v: 'All' | ResolutionOutcome) => void;
  onExportCsv: () => void;
}

export function ConversationFilters({
  query,
  dateFilter,
  agentFilter,
  languageFilter,
  directionFilter,
  statusFilter,
  outcomeFilter,
  uniqueAgents,
  onQueryChange,
  onDateChange,
  onAgentChange,
  onLanguageChange,
  onDirectionChange,
  onStatusChange,
  onOutcomeChange,
  onExportCsv,
}: ConversationFiltersProps): JSX.Element {
  return (
    <div className="fv-card space-y-3 p-4">
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-[220px] flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-navy-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search conversation history"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search ID, caller, agent, shipment, or incident…"
            className="min-h-[38px] w-full rounded-xl border border-navy/15 bg-frost pl-8 pr-3 text-xs text-navy"
          />
        </div>

        <button
          type="button"
          onClick={onExportCsv}
          className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'gap-1.5')}
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Export CSV (Demo)
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        <select
          aria-label="Filter history by date"
          value={dateFilter}
          onChange={(e) => onDateChange(e.target.value as 'All' | '2026-12-16' | '2026-12-15')}
          className="min-h-[36px] rounded-xl border border-navy/15 bg-frost px-2.5 text-xs font-semibold text-navy"
        >
          <option value="All">All Dates</option>
          <option value="2026-12-16">Today (Dec 16)</option>
          <option value="2026-12-15">Yesterday (Dec 15)</option>
        </select>

        <select
          aria-label="Filter history by agent"
          value={agentFilter}
          onChange={(e) => onAgentChange(e.target.value)}
          className="min-h-[36px] rounded-xl border border-navy/15 bg-frost px-2.5 text-xs font-semibold text-navy"
        >
          <option value="All">All Agents</option>
          {uniqueAgents.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter history by language"
          value={languageFilter}
          onChange={(e) => onLanguageChange(e.target.value as 'All' | VoiceLanguage)}
          className="min-h-[36px] rounded-xl border border-navy/15 bg-frost px-2.5 text-xs font-semibold text-navy"
        >
          <option value="All">All Languages</option>
          {(['English', 'Tamil', 'Hindi', 'Kannada'] as const).map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter history by call direction"
          value={directionFilter}
          onChange={(e) => onDirectionChange(e.target.value as 'All' | CallDirection)}
          className="min-h-[36px] rounded-xl border border-navy/15 bg-frost px-2.5 text-xs font-semibold text-navy"
        >
          <option value="All">All Directions</option>
          <option value="Inbound">Inbound</option>
          <option value="Outbound">Outbound</option>
          <option value="Browser simulation">Browser simulation</option>
        </select>

        <select
          aria-label="Filter history by status"
          value={statusFilter}
          onChange={(e) => onStatusChange(e.target.value as 'All' | LiveCallStatus)}
          className="min-h-[36px] rounded-xl border border-navy/15 bg-frost px-2.5 text-xs font-semibold text-navy"
        >
          {STATUS_OPTS.map((s) => (
            <option key={s} value={s}>
              {s === 'All' ? 'All Statuses' : s}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter history by resolution outcome"
          value={outcomeFilter}
          onChange={(e) => onOutcomeChange(e.target.value as 'All' | ResolutionOutcome)}
          className="min-h-[36px] rounded-xl border border-navy/15 bg-frost px-2.5 text-xs font-semibold text-navy"
        >
          {OUTCOME_OPTS.map((o) => (
            <option key={o} value={o}>
              {o === 'All' ? 'All Outcomes' : o}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
