import { useMemo, useState } from 'react';
import type {
  CallDirection,
  LiveCallStatus,
  ResolutionOutcome,
  VoiceCall,
} from '@/types/call.types';
import type { VoiceLanguage } from '@/types/onboarding.types';

export type HistorySortField = 'id' | 'callerName' | 'durationSec' | 'callDateIso' | 'status';

export function useConversationFilters(workspaceCalls: ReadonlyArray<VoiceCall>) {
  const [query, setQuery] = useState('');
  const [dateFilter, setDateFilter] = useState<'All' | '2026-12-16' | '2026-12-15'>('All');
  const [agentFilter, setAgentFilter] = useState('All');
  const [languageFilter, setLanguageFilter] = useState<'All' | VoiceLanguage>('All');
  const [directionFilter, setDirectionFilter] = useState<'All' | CallDirection>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | LiveCallStatus>('All');
  const [outcomeFilter, setOutcomeFilter] = useState<'All' | ResolutionOutcome>('All');
  const [sortField, setSortField] = useState<HistorySortField>('callDateIso');
  const [sortAsc, setSortAsc] = useState(false);
  const [page, setPage] = useState(1);

  const uniqueAgents = useMemo(
    () => Array.from(new Set(workspaceCalls.map((c) => c.agentName))),
    [workspaceCalls],
  );

  const filteredCalls = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = workspaceCalls.filter((c) => {
      if (dateFilter !== 'All' && c.metadata.callDateIso !== dateFilter) return false;
      if (agentFilter !== 'All' && c.agentName !== agentFilter) return false;
      if (languageFilter !== 'All' && c.language !== languageFilter) return false;
      if (directionFilter !== 'All' && c.direction !== directionFilter) return false;
      if (statusFilter !== 'All' && c.status !== statusFilter) return false;
      if (outcomeFilter !== 'All' && c.resolutionOutcome !== outcomeFilter) return false;
      if (!q) return true;
      return (
        c.id.toLowerCase().includes(q) ||
        c.callerName.toLowerCase().includes(q) ||
        c.agentName.toLowerCase().includes(q) ||
        c.relatedShipmentId.toLowerCase().includes(q) ||
        (c.relatedIncidentId ?? '').toLowerCase().includes(q) ||
        c.purpose.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortField === 'durationSec') {
        return sortAsc ? a.durationSec - b.durationSec : b.durationSec - a.durationSec;
      }
      const valA =
        sortField === 'callDateIso' ? a.metadata.callDateIso : String(a[sortField]).toLowerCase();
      const valB =
        sortField === 'callDateIso' ? b.metadata.callDateIso : String(b[sortField]).toLowerCase();
      if (valA < valB) return sortAsc ? -1 : 1;
      if (valA > valB) return sortAsc ? 1 : -1;
      return 0;
    });
  }, [
    workspaceCalls,
    query,
    dateFilter,
    agentFilter,
    languageFilter,
    directionFilter,
    statusFilter,
    outcomeFilter,
    sortField,
    sortAsc,
  ]);

  const resetFilters = (): void => {
    setQuery('');
    setDateFilter('All');
    setAgentFilter('All');
    setLanguageFilter('All');
    setDirectionFilter('All');
    setStatusFilter('All');
    setOutcomeFilter('All');
    setPage(1);
  };

  return {
    query,
    setQuery: (v: string) => {
      setQuery(v);
      setPage(1);
    },
    dateFilter,
    setDateFilter: (v: 'All' | '2026-12-16' | '2026-12-15') => {
      setDateFilter(v);
      setPage(1);
    },
    agentFilter,
    setAgentFilter: (v: string) => {
      setAgentFilter(v);
      setPage(1);
    },
    languageFilter,
    setLanguageFilter: (v: 'All' | VoiceLanguage) => {
      setLanguageFilter(v);
      setPage(1);
    },
    directionFilter,
    setDirectionFilter: (v: 'All' | CallDirection) => {
      setDirectionFilter(v);
      setPage(1);
    },
    statusFilter,
    setStatusFilter: (v: 'All' | LiveCallStatus) => {
      setStatusFilter(v);
      setPage(1);
    },
    outcomeFilter,
    setOutcomeFilter: (v: 'All' | ResolutionOutcome) => {
      setOutcomeFilter(v);
      setPage(1);
    },
    sortField,
    sortAsc,
    toggleSort: (field: HistorySortField) => {
      if (sortField === field) {
        setSortAsc((prev) => !prev);
      } else {
        setSortField(field);
        setSortAsc(true);
      }
      setPage(1);
    },
    page,
    setPage,
    uniqueAgents,
    filteredCalls,
    resetFilters,
  };
}
