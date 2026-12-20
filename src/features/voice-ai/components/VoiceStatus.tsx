import { Activity, Clock, Cpu, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';
import type {
  BackendHealthStatus,
  VoiceConversationState,
  VoicePipelineLatencies,
} from '../types/voice.types';
import { formatDuration, MAX_RECORDING_SECONDS } from '../utils/audio';

interface VoiceStatusProps {
  state: VoiceConversationState;
  elapsedSeconds: number;
  turnCount: number;
  maxTurns: number;
  sessionId: string | null;
  lastLatencies: VoicePipelineLatencies | null;
  backendHealth: BackendHealthStatus | null;
  reducedMotion: boolean;
}

const STATE_LABELS: Record<VoiceConversationState, { label: string; tone: string }> = {
  idle: { label: 'Ready to Connect', tone: 'bg-surface/10 text-powder border-frost/20' },
  requesting_permission: {
    label: 'Requesting Microphone…',
    tone: 'bg-powder/20 text-frost border-powder/40',
  },
  ready: { label: 'Mic Ready', tone: 'bg-success-soft text-success border-success/30' },
  recording: {
    label: 'Recording Audio',
    tone: 'bg-coral text-navy border-coral font-extrabold',
  },
  uploading: { label: 'Uploading Audio…', tone: 'bg-powder/25 text-frost border-powder/40' },
  processing: { label: 'Processing Turn…', tone: 'bg-powder/25 text-frost border-powder/40' },
  speaking: { label: 'AI Speaking', tone: 'bg-powder text-navy border-powder font-bold' },
  error: { label: 'Attention Needed', tone: 'bg-coral-soft text-coral-ink border-coral/40' },
  ended: { label: 'Session Ended', tone: 'bg-surface/10 text-powder border-frost/20' },
};

export function VoiceStatus({
  state,
  elapsedSeconds,
  turnCount,
  maxTurns,
  sessionId,
  lastLatencies,
  backendHealth,
  reducedMotion,
}: VoiceStatusProps): JSX.Element {
  const badge = STATE_LABELS[state];
  const progressPct = Math.min(100, Math.round((elapsedSeconds / MAX_RECORDING_SECONDS) * 100));

  return (
    <div className="space-y-3 rounded-2xl border border-frost/15 bg-surface/5 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            role="status"
            aria-live="polite"
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold uppercase tracking-wider',
              badge.tone,
            )}
          >
            {state === 'recording' ? (
              <span
                aria-hidden="true"
                className={cn('h-2 w-2 rounded-full bg-navy', !reducedMotion && 'animate-pulse')}
              />
            ) : (
              <Activity className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{badge.label}</span>
          </span>

          <span className="inline-flex items-center gap-1 rounded-full border border-frost/15 bg-surface/5 px-2.5 py-1 text-[11px] font-medium text-powder">
            Turn {turnCount}/{maxTurns}
          </span>

          {sessionId ? (
            <span className="rounded-full border border-frost/15 bg-surface/5 px-2.5 py-1 font-mono text-[10px] text-powder">
              Session {sessionId.slice(0, 12)}…
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {state === 'recording' ? (
            <span className="inline-flex items-center gap-1 font-mono font-bold text-coral">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {formatDuration(elapsedSeconds)} / {formatDuration(MAX_RECORDING_SECONDS)}
            </span>
          ) : null}

          {lastLatencies ? (
            <span
              className="inline-flex items-center gap-1 rounded-full border border-frost/15 bg-surface/10 px-2.5 py-1 font-mono text-[11px] text-frost"
              title={`STT ${lastLatencies.stt_ms}ms · LLM ${lastLatencies.llm_ms}ms · TTS ${lastLatencies.tts_ms}ms`}
            >
              <Cpu className="h-3 w-3 text-powder" aria-hidden="true" />
              Measured {lastLatencies.total_ms}ms
            </span>
          ) : null}
        </div>
      </div>

      {state === 'recording' ? (
        <div
          aria-label="Recording duration limit progress"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={MAX_RECORDING_SECONDS}
          aria-valuenow={elapsedSeconds}
          className="h-1.5 w-full overflow-hidden rounded-full bg-frost/15"
        >
          <div
            className="h-full bg-coral transition-[width] duration-150"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-2 text-[11px] text-powder">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-powder" aria-hidden="true" />
        {backendHealth ? (
          <span>
            Backend online · LLM:{' '}
            <strong className="text-frost">{backendHealth.llm_provider.status}</strong> · STT:{' '}
            <strong className="text-frost">{backendHealth.stt_provider.status}</strong> · TTS:{' '}
            <strong className="text-frost">{backendHealth.tts_provider.status}</strong>
          </span>
        ) : (
          <span>Backend status unavailable — start FastAPI server on configured API URL.</span>
        )}
      </div>
    </div>
  );
}
