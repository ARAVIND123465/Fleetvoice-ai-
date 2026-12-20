import { Activity, Cpu, ShieldCheck, Wifi } from 'lucide-react';
import { cn } from '@/lib/utils';
import type {
  RealtimeConversationState,
  RealtimeLatencySnapshot,
  RealtimeStatusApiResponse,
  RealtimeUsageSnapshot,
} from '../types/realtime.types';

interface ConnectionStatusProps {
  state: RealtimeConversationState;
  realtimeSessionId: string | null;
  realtimeStatus: RealtimeStatusApiResponse | null;
  latencies: RealtimeLatencySnapshot;
  usage: RealtimeUsageSnapshot;
  underrunCount: number;
  reducedMotion: boolean;
}

const REALTIME_STATE_UI: Record<RealtimeConversationState, { label: string; tone: string }> = {
  idle: { label: 'Ready', tone: 'bg-surface/10 text-powder border-frost/20' },
  connecting: { label: 'Connecting…', tone: 'bg-powder/20 text-frost border-powder/40' },
  listening: { label: 'Listening', tone: 'bg-success-soft text-success border-success/30' },
  user_speaking: {
    label: 'Hearing your voice',
    tone: 'bg-coral text-navy border-coral font-extrabold',
  },
  processing: { label: 'Processing', tone: 'bg-powder/25 text-frost border-powder/40' },
  assistant_speaking: {
    label: 'Speaking',
    tone: 'bg-powder text-navy border-powder font-bold',
  },
  interrupted: { label: 'Interrupted', tone: 'bg-coral-soft text-coral-ink border-coral/40' },
  reconnecting: { label: 'Reconnecting…', tone: 'bg-powder/20 text-frost border-powder/40' },
  error: { label: 'Attention Needed', tone: 'bg-coral-soft text-coral-ink border-coral/40' },
  ended: { label: 'Session ended', tone: 'bg-surface/10 text-powder border-frost/20' },
};

export function ConnectionStatus({
  state,
  realtimeSessionId,
  realtimeStatus,
  latencies,
  usage,
  underrunCount,
  reducedMotion,
}: ConnectionStatusProps): JSX.Element {
  const ui = REALTIME_STATE_UI[state];

  return (
    <div className="space-y-3 rounded-2xl border border-frost/15 bg-surface/5 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            role="status"
            aria-live="polite"
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold uppercase tracking-wider',
              ui.tone,
            )}
          >
            {state === 'user_speaking' || state === 'listening' ? (
              <span
                aria-hidden="true"
                className={cn(
                  'h-2 w-2 rounded-full',
                  state === 'user_speaking' ? 'bg-navy' : 'bg-success',
                  !reducedMotion && 'animate-pulse',
                )}
              />
            ) : (
              <Activity className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{ui.label}</span>
          </span>

          <span className="rounded-full border border-frost/15 bg-surface/5 px-2.5 py-1 text-[11px] font-medium text-powder">
            Turns {usage.turnsUsed}/{usage.maxTurns}
          </span>

          {realtimeSessionId ? (
            <span className="rounded-full border border-frost/15 bg-surface/5 px-2.5 py-1 font-mono text-[10px] text-powder">
              {realtimeSessionId.slice(0, 12)}…
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          {latencies.wsConnectMs !== null ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-frost/15 bg-surface/10 px-2.5 py-0.5 font-mono text-frost">
              <Wifi className="h-3 w-3 text-powder" aria-hidden="true" />
              WS {latencies.wsConnectMs}ms
            </span>
          ) : null}

          {latencies.totalResponseMs !== null ? (
            <span
              className="inline-flex items-center gap-1 rounded-full border border-frost/15 bg-surface/10 px-2.5 py-0.5 font-mono text-frost"
              title={`STT Final: ${latencies.finalTranscriptMs ?? '-'}ms · LLM First: ${latencies.llmFirstTokenMs ?? '-'}ms · TTS First Byte: ${latencies.ttsFirstByteMs ?? '-'}ms · Playback: ${latencies.clientTimeToPlaybackMs ?? '-'}ms`}
            >
              <Cpu className="h-3 w-3 text-powder" aria-hidden="true" />
              Measured Turn {latencies.totalResponseMs}ms
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-powder">
        <div className="flex items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-powder" aria-hidden="true" />
          {realtimeStatus ? (
            <span>
              Realtime Status: <strong className="text-frost">{realtimeStatus.status}</strong> · STT{' '}
              <strong className="text-frost">{realtimeStatus.stt_model}</strong> · TTS{' '}
              <strong className="text-frost">{realtimeStatus.tts_model}</strong> (
              {realtimeStatus.tts_output_format})
            </span>
          ) : (
            <span>Realtime backend status unavailable.</span>
          )}
        </div>

        <span className="font-mono text-[10px] text-powder">
          Audio budget: {usage.audioSecondsUsed}s · Chars: {usage.charactersUsed}
          {underrunCount > 0 ? ` · Underruns: ${underrunCount}` : ''}
        </span>
      </div>
    </div>
  );
}
