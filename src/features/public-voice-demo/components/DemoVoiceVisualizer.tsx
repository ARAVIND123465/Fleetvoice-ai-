import { AudioVisualizer } from '@/features/voice-ai/components/AudioVisualizer';
import { cn } from '@/lib/utils';
import type { PublicDemoLifecycleState } from '../types/demo.types';

interface DemoVoiceVisualizerProps {
  state: PublicDemoLifecycleState;
  isMuted: boolean;
  micAnalyser: AnalyserNode | null;
  playbackAnalyser: AnalyserNode | null;
  reducedMotion: boolean;
}

const STATE_METADATA: Record<
  PublicDemoLifecycleState,
  { label: string; hint: string; dotClass: string }
> = {
  idle: {
    label: 'Ready to Talk',
    hint: 'Click Start Voice Conversation or pick a sample question below.',
    dotClass: 'bg-powder',
  },
  requesting_permission: {
    label: 'Requesting Microphone',
    hint: 'Allow browser microphone access to speak naturally with FleetVoice AI.',
    dotClass: 'bg-coral',
  },
  connecting: {
    label: 'Connecting Demo Session',
    hint: 'Initializing secure temporary voice demo pipeline…',
    dotClass: 'bg-powder',
  },
  listening: {
    label: 'Listening',
    hint: 'Speak normally in English, Tamil, Hindi, Kannada, or mixed phrases.',
    dotClass: 'bg-powder',
  },
  user_speaking: {
    label: 'User Speaking',
    hint: 'Capturing speech — pause briefly when finished so AI can respond.',
    dotClass: 'bg-coral',
  },
  processing: {
    label: 'Processing Turn',
    hint: 'Transcribing speech and generating FleetVoice AI logistics response…',
    dotClass: 'bg-powder',
  },
  ai_speaking: {
    label: 'AI Speaking',
    hint: 'Playing response voice audio — click Interrupt AI anytime to cut in.',
    dotClass: 'bg-coral',
  },
  interrupted: {
    label: 'Interrupted',
    hint: 'Playback stopped cleanly — ready for your next question.',
    dotClass: 'bg-coral',
  },
  reconnecting: {
    label: 'Reconnecting',
    hint: 'Restoring temporary voice stream cleanly…',
    dotClass: 'bg-coral',
  },
  error: {
    label: 'Attention Needed',
    hint: 'Review the notice below or continue smoothly using text fallback.',
    dotClass: 'bg-coral',
  },
  session_expired: {
    label: 'Session Expired',
    hint: 'Temporary demo time or turn cap reached. Start a fresh session anytime.',
    dotClass: 'bg-coral',
  },
  ended: {
    label: 'Call Ended',
    hint: 'Temporary audio and transcript cleared from active connection.',
    dotClass: 'bg-powder/60',
  },
};

export function DemoVoiceVisualizer({
  state,
  isMuted,
  micAnalyser,
  playbackAnalyser,
  reducedMotion,
}: DemoVoiceVisualizerProps): JSX.Element {
  const meta = STATE_METADATA[state];
  const vizMode =
    state === 'user_speaking' || state === 'listening'
      ? 'recording'
      : state === 'ai_speaking'
        ? 'speaking'
        : state === 'processing' || state === 'connecting' || state === 'reconnecting'
          ? 'processing'
          : 'idle';

  return (
    <div className="space-y-2 rounded-2xl border border-frost/15 bg-navy-mid p-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className={cn(
              'h-2.5 w-2.5 rounded-full',
              meta.dotClass,
              !reducedMotion &&
                (state === 'user_speaking' || state === 'ai_speaking' || state === 'listening') &&
                'animate-pulse',
            )}
          />
          <strong className="font-semibold text-frost" role="status" aria-live="polite">
            {meta.label}
          </strong>
        </div>

        <div className="flex items-center gap-2 font-mono text-[10px]">
          <span
            className={cn(
              'rounded-full px-2 py-0.5',
              isMuted
                ? 'border border-coral/40 bg-coral/15 text-coral'
                : 'border border-frost/15 bg-surface/10 text-powder',
            )}
          >
            {isMuted ? 'Mic Muted' : 'Mic Live Status'}
          </span>
          {state === 'ai_speaking' ? (
            <span className="rounded-full border border-coral/40 bg-coral/15 px-2 py-0.5 text-coral">
              AI Audio Active
            </span>
          ) : null}
        </div>
      </div>

      <AudioVisualizer
        mode={vizMode}
        micAnalyser={micAnalyser}
        playbackAnalyser={playbackAnalyser}
        isMuted={isMuted}
        reducedMotion={reducedMotion}
      />

      <p className="text-[11px] text-powder/85">{meta.hint}</p>
    </div>
  );
}
