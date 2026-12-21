import { type FormEvent, useState } from 'react';
import { Hand, Mic, MicOff, PhoneOff, RotateCcw, Send, Square } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { PublicDemoLifecycleState, PublicDemoTransportMode } from '../types/demo.types';

interface DemoCallControlsProps {
  state: PublicDemoLifecycleState;
  transportMode: PublicDemoTransportMode;
  hasActiveMic: boolean;
  isMuted: boolean;
  isTurnRecording: boolean;
  recordingElapsedSeconds: number;
  demoDisabled: boolean;
  turnLimitReached: boolean;
  onStartVoice: () => void;
  onSwitchToVoice: () => void;
  onToggleTurnRecording: () => void;
  onToggleMute: () => void;
  onInterrupt: () => void;
  onEndCall: () => void;
  onReset: () => void;
  onSendText: (message: string) => Promise<void>;
}

export function DemoCallControls({
  state,
  transportMode,
  hasActiveMic,
  isMuted,
  isTurnRecording,
  recordingElapsedSeconds,
  demoDisabled,
  turnLimitReached,
  onStartVoice,
  onSwitchToVoice,
  onToggleTurnRecording,
  onToggleMute,
  onInterrupt,
  onEndCall,
  onReset,
  onSendText,
}: DemoCallControlsProps): JSX.Element {
  const [draft, setDraft] = useState<string>('');

  const sessionTerminated = state === 'session_expired' || state === 'ended';
  const isBusy =
    state === 'requesting_permission' ||
    state === 'connecting' ||
    state === 'processing' ||
    state === 'reconnecting';
  const callActive =
    hasActiveMic &&
    (state === 'listening' ||
      state === 'user_speaking' ||
      state === 'processing' ||
      state === 'ai_speaking' ||
      state === 'interrupted' ||
      state === 'reconnecting');
  const textBlocked =
    demoDisabled || sessionTerminated || turnLimitReached || state === 'processing';

  const handleSubmit = async (ev: FormEvent): Promise<void> => {
    ev.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned || textBlocked) return;
    setDraft('');
    await onSendText(cleaned);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {!callActive && !sessionTerminated ? (
          <button
            type="button"
            disabled={demoDisabled || isBusy || turnLimitReached}
            onClick={transportMode === 'text' ? onSwitchToVoice : onStartVoice}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-coral px-4 py-2.5 text-sm font-bold text-navy shadow-sm transition-opacity hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-frost disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Mic className="h-4 w-4" aria-hidden="true" />
            <span>
              {state === 'requesting_permission'
                ? 'Requesting Mic…'
                : state === 'connecting'
                  ? 'Connecting…'
                  : 'Start Voice Conversation'}
            </span>
          </button>
        ) : null}

        {sessionTerminated ? (
          <button
            type="button"
            disabled={demoDisabled}
            onClick={onReset}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-coral px-4 py-2.5 text-sm font-bold text-navy shadow-sm transition-opacity hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-frost disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Start Fresh Demo Session</span>
          </button>
        ) : null}

        {callActive && transportMode === 'turn_based' ? (
          <button
            type="button"
            disabled={state === 'processing' || turnLimitReached}
            onClick={onToggleTurnRecording}
            className={cn(
              'inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral disabled:opacity-50',
              isTurnRecording
                ? 'bg-coral text-navy'
                : 'border border-powder/40 bg-surface/10 text-frost hover:border-coral',
            )}
          >
            {isTurnRecording ? (
              <>
                <Square className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Stop &amp; Send ({recordingElapsedSeconds}s)</span>
              </>
            ) : (
              <>
                <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Record Voice Turn</span>
              </>
            )}
          </button>
        ) : null}

        {callActive ? (
          <>
            <button
              type="button"
              aria-pressed={isMuted}
              onClick={onToggleMute}
              className={cn(
                'inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral',
                isMuted
                  ? 'border-coral bg-coral/20 text-coral'
                  : 'border-frost/20 bg-surface/10 text-frost hover:border-powder',
              )}
            >
              {isMuted ? (
                <MicOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Mic className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{isMuted ? 'Unmute Mic' : 'Mute Mic'}</span>
            </button>

            <button
              type="button"
              disabled={state !== 'ai_speaking'}
              onClick={onInterrupt}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-frost/20 bg-surface/10 px-3.5 py-2 text-xs font-semibold text-frost transition-colors hover:border-coral focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Hand className="h-4 w-4 text-coral" aria-hidden="true" />
              <span>Interrupt AI</span>
            </button>

            <button
              type="button"
              aria-label="End call"
              onClick={onEndCall}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-coral/40 bg-coral/15 px-3.5 py-2 text-xs font-bold text-coral transition-colors hover:bg-coral hover:text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-frost"
            >
              <PhoneOff className="h-4 w-4" aria-hidden="true" />
              <span>End Call</span>
            </button>
          </>
        ) : null}
      </div>

      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <label htmlFor="public-demo-text-input" className="sr-only">
          Type a logistics question as text fallback
        </label>
        <input
          id="public-demo-text-input"
          type="text"
          value={draft}
          disabled={textBlocked}
          maxLength={600}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={
            sessionTerminated
              ? 'Session finished — start a fresh session above to continue'
              : turnLimitReached
                ? 'Demo turn cap reached — start a fresh session or book a demo'
                : 'Or type a message (text fallback always available)…'
          }
          className="min-h-[44px] flex-1 rounded-xl border border-frost/20 bg-navy-mid px-3 py-2 text-xs text-frost placeholder:text-powder/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral disabled:cursor-not-allowed disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={textBlocked || !draft.trim()}
          aria-label="Send message"
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-powder/35 bg-surface/15 px-3.5 py-2 text-xs font-bold text-frost transition-colors hover:border-coral hover:bg-coral hover:text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Send className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>
    </div>
  );
}
