import { LayoutGrid, List, Search } from 'lucide-react';
import type { VoiceLanguage } from '@/types/onboarding.types';
import type { AgentCategory, AgentStatus } from '@/types/voiceAgent.types';
import { cn } from '@/lib/utils';

const STATUS_OPTIONS: ReadonlyArray<'All' | AgentStatus> = [
  'All',
  'Published',
  'Draft',
  'Paused',
  'Archived',
];

const CATEGORY_OPTIONS: ReadonlyArray<'All' | AgentCategory> = [
  'All',
  'Driver Check-in',
  'Breakdown Assistance',
  'Shipment Tracking',
  'Warehouse Coordination',
  'Customer Support',
  'Delivery Confirmation',
  'Freight Booking',
  'Incident Escalation',
  'Custom',
];

const LANGUAGE_OPTIONS: ReadonlyArray<'All' | VoiceLanguage> = [
  'All',
  'English',
  'Tamil',
  'Hindi',
  'Kannada',
];

interface AgentFiltersProps {
  query: string;
  statusFilter: 'All' | AgentStatus;
  categoryFilter: 'All' | AgentCategory;
  languageFilter: 'All' | VoiceLanguage;
  sortBy: 'name' | 'updated' | 'calls';
  viewMode: 'grid' | 'table';
  onQueryChange: (val: string) => void;
  onStatusChange: (val: 'All' | AgentStatus) => void;
  onCategoryChange: (val: 'All' | AgentCategory) => void;
  onLanguageChange: (val: 'All' | VoiceLanguage) => void;
  onSortChange: (val: 'name' | 'updated' | 'calls') => void;
  onViewModeChange: (mode: 'grid' | 'table') => void;
}

export function AgentFilters({
  query,
  statusFilter,
  categoryFilter,
  languageFilter,
  sortBy,
  viewMode,
  onQueryChange,
  onStatusChange,
  onCategoryChange,
  onLanguageChange,
  onSortChange,
  onViewModeChange,
}: AgentFiltersProps): JSX.Element {
  return (
    <div className="fv-card flex flex-wrap items-center gap-3 p-3.5">
      <div className="relative min-w-[200px] flex-1">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-navy-muted"
          aria-hidden="true"
        />
        <input
          type="search"
          aria-label="Search voice agents"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Search agents by name or purpose…"
          className="min-h-[38px] w-full rounded-xl border border-navy/15 bg-frost/80 pl-8 pr-3 text-xs text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral"
        />
      </div>

      <select
        aria-label="Filter agents by status"
        value={statusFilter}
        onChange={(e) => onStatusChange(e.target.value as 'All' | AgentStatus)}
        className="min-h-[38px] rounded-xl border border-navy/15 bg-frost/80 px-3 text-xs font-semibold text-navy"
      >
        {STATUS_OPTIONS.map((opt) => (
          <option key={opt} value={opt}>
            {opt === 'All' ? 'All Statuses' : opt}
          </option>
        ))}
      </select>

      <select
        aria-label="Filter agents by category"
        value={categoryFilter}
        onChange={(e) => onCategoryChange(e.target.value as 'All' | AgentCategory)}
        className="min-h-[38px] rounded-xl border border-navy/15 bg-frost/80 px-3 text-xs font-semibold text-navy"
      >
        {CATEGORY_OPTIONS.map((opt) => (
          <option key={opt} value={opt}>
            {opt === 'All' ? 'All Agent Types' : opt}
          </option>
        ))}
      </select>

      <select
        aria-label="Filter agents by language"
        value={languageFilter}
        onChange={(e) => onLanguageChange(e.target.value as 'All' | VoiceLanguage)}
        className="min-h-[38px] rounded-xl border border-navy/15 bg-frost/80 px-3 text-xs font-semibold text-navy"
      >
        {LANGUAGE_OPTIONS.map((opt) => (
          <option key={opt} value={opt}>
            {opt === 'All' ? 'All Languages' : opt}
          </option>
        ))}
      </select>

      <select
        aria-label="Sort voice agents"
        value={sortBy}
        onChange={(e) => onSortChange(e.target.value as 'name' | 'updated' | 'calls')}
        className="min-h-[38px] rounded-xl border border-navy/15 bg-frost/80 px-3 text-xs font-semibold text-navy"
      >
        <option value="updated">Sort: Recently Updated</option>
        <option value="name">Sort: Name (A–Z)</option>
        <option value="calls">Sort: Simulated Calls</option>
      </select>

      <div
        role="group"
        aria-label="Agent list layout view"
        className="flex items-center rounded-xl border border-navy/15 bg-frost p-0.5"
      >
        <button
          type="button"
          aria-label="Grid view"
          aria-pressed={viewMode === 'grid'}
          onClick={() => onViewModeChange('grid')}
          className={cn(
            'grid h-8 w-8 place-items-center rounded-lg transition-colors',
            viewMode === 'grid' ? 'bg-navy text-frost' : 'text-navy-muted hover:text-navy',
          )}
        >
          <LayoutGrid className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="Table view"
          aria-pressed={viewMode === 'table'}
          onClick={() => onViewModeChange('table')}
          className={cn(
            'grid h-8 w-8 place-items-center rounded-lg transition-colors',
            viewMode === 'table' ? 'bg-navy text-frost' : 'text-navy-muted hover:text-navy',
          )}
        >
          <List className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
