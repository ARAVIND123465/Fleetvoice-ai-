import { FRONTEND_ENV } from '@/config/env';

export interface SessionMemoryStatsSnapshot {
  session_id: string;
  recent_message_count: number;
  confirmed_entity_count: number;
  unconfirmed_entity_count: number;
  estimated_context_tokens: number;
  token_count_source: 'measured' | 'estimated';
  actual_provider_tokens_total: number;
  summary_available: boolean;
  summarization_count: number;
  last_summarization_latency_ms: number | null;
  estimated_tokens_saved: number;
  last_context_build_latency_ms: number | null;
  active_workflow: string | null;
  workflow_status: string | null;
  language_preference: string;
  expires_at_epoch: number;
  active_sessions_total: number;
  cleanup_eviction_count: number;
  persistence_enabled: boolean;
}

function getBaseUrl(override?: string): string {
  return (override ?? FRONTEND_ENV.apiBaseUrl).replace(/\/+$/, '');
}

export async function fetchSessionMemoryStats(params: {
  sessionId: string;
  baseUrl?: string;
  signal?: AbortSignal;
}): Promise<SessionMemoryStatsSnapshot | null> {
  try {
    const res = await fetch(
      `${getBaseUrl(params.baseUrl)}/api/v1/ai/sessions/${encodeURIComponent(params.sessionId)}/memory/stats`,
      {
        method: 'GET',
        headers: { 'X-Session-ID': params.sessionId },
        signal: params.signal,
      },
    );
    if (!res.ok) return null;
    return (await res.json()) as SessionMemoryStatsSnapshot;
  } catch {
    return null;
  }
}

export async function resetSessionMemory(params: {
  sessionId: string;
  baseUrl?: string;
}): Promise<boolean> {
  try {
    const res = await fetch(
      `${getBaseUrl(params.baseUrl)}/api/v1/ai/sessions/${encodeURIComponent(params.sessionId)}/memory`,
      {
        method: 'DELETE',
        headers: { 'X-Session-ID': params.sessionId },
      },
    );
    return res.ok;
  } catch {
    return false;
  }
}
