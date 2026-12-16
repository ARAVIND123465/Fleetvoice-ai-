import { useMemo } from 'react';
import { computeConversationAnalytics } from '@/services/mockConversation.service';
import type { VoiceCall } from '@/types/call.types';
import type { VoiceLanguage } from '@/types/onboarding.types';

export function useConversationAnalytics(params: {
  calls: ReadonlyArray<VoiceCall>;
  dateFilter: string;
  agentFilter: string;
  languageFilter: 'All' | VoiceLanguage;
}) {
  const { calls, dateFilter, agentFilter, languageFilter } = params;

  return useMemo(() => {
    const filtered = calls.filter((c) => {
      if (dateFilter !== 'All' && c.metadata.callDateIso !== dateFilter) return false;
      if (agentFilter !== 'All' && c.agentName !== agentFilter) return false;
      if (languageFilter !== 'All' && c.language !== languageFilter) return false;
      return true;
    });
    return computeConversationAnalytics(filtered);
  }, [calls, dateFilter, agentFilter, languageFilter]);
}
