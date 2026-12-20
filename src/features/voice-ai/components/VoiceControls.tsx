import {
  Mic,
  MicOff,
  Pause,
  PhoneCall,
  PhoneOff,
  Play,
  RotateCcw,
  Square,
  Volume2,
  XCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { AudioPlaybackState, VoiceConversationState } from '../types/voice.types';

interface VoiceControlsProps {
  state: VoiceConversationState;
  isMuted: boolean;
  hasActiveMic: boolean;
  playbackState: AudioPlaybackState;
  hasReplayableAudio: boolean;
  volume: number;
  consentAccepted: boolean;
  onStartConversation: () => void;
  onCancelRecording: () => void;
  onCancelRequest: () => void;
  onToggleMute: () => void;
  onPausePlayback: () => void;
  onResumePlayback: () => void;
  onReplayLast: () => void;
  onStopPlayback: () => void;
  onVolumeChange: (val: number) => void;
  onResetConversation: () => void;
  onEndConversation: () => void;
}

export function VoiceControls({
  state,
  isMuted,
  hasActiveMic,
  playbackState,
  hasReplayableAudio,
  volume,
  consentAccepted,
  onStartConversation,
  onCancelRecording,
  onCancelRequest,
  onToggleMute,
  onPausePlayback,
  onResumePlayback,
  onReplayLast,
  onStopPlayback,
  onVolumeChange,
  onResetConversation,
  onEndConversation,
}: VoiceControlsProps): JSX.Element {
  const isRecording = state === 'recording';
  const isBusy =
    state === 'requesting_permission' || state === 'uploading' || state === 'processing';
  const canStartConversation = state === 'idle' || state === 'ended' || !hasActiveMic;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {canStartConversation ? (
          <button
            type="button"
            disabled={isBusy || !consentAccepted}
            onClick={onStartConversation}
            className={cn(
              'inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-coral px-3.5 text-xs font-bold text-navy hover:bg-coral-deep hover:text-frost',
              (isBusy || !consentAccepted) && 'cursor-not-allowed opacity-50',
            )}
          >
            <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {state === 'requesting_permission'
                ? 'Requesting Mic…'
                : state === 'ended'
                  ? 'Start New Conversation'
                  : 'Start Conversation'}
            </span>
          </button>
        ) : null}

        {hasActiveMic ? (
          <button
            type="button"
            disabled={isBusy}
            onClick={onToggleMute}
            aria-pressed={isMuted}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-frost/20 bg-navy-mid px-3 text-xs font-semibold text-frost hover:border-powder disabled:opacity-50"
          >
            {isMuted ? (
              <>
                <MicOff className="h-3.5 w-3.5 text-coral" aria-hidden="true" />
                <span>Unmute Mic</span>
              </>
            ) : (
              <>
                <Mic className="h-3.5 w-3.5 text-powder" aria-hidden="true" />
                <span>Mute Mic</span>
              </>
            )}
          </button>
        ) : null}

        {isRecording ? (
          <button
            type="button"
            onClick={onCancelRecording}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-coral/40 bg-coral/15 px-3 text-xs font-semibold text-coral hover:bg-coral/25"
          >
            <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Cancel Recording</span>
          </button>
        ) : null}

        {state === 'uploading' || state === 'processing' ? (
          <button
            type="button"
            onClick={onCancelRequest}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-coral/40 bg-coral/15 px-3 text-xs font-semibold text-coral hover:bg-coral/25"
          >
            <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Cancel Request</span>
          </button>
        ) : null}

        {/* Playback Controls */}
        {playbackState === 'playing' ? (
          <button
            type="button"
            onClick={onPausePlayback}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-frost/20 bg-surface/10 px-3 text-xs font-semibold text-frost hover:bg-surface/15"
          >
            <Pause className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Pause Audio</span>
          </button>
        ) : playbackState === 'paused' || playbackState === 'blocked' ? (
          <button
            type="button"
            onClick={onResumePlayback}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-powder px-3 text-xs font-bold text-navy hover:bg-frost"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{playbackState === 'blocked' ? 'Play AI Response' : 'Resume Audio'}</span>
          </button>
        ) : null}

        {hasReplayableAudio && !isRecording && !isBusy ? (
          <button
            type="button"
            onClick={onReplayLast}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-frost/20 px-3 text-xs font-semibold text-frost hover:bg-surface/10"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Replay Last</span>
          </button>
        ) : null}

        {playbackState === 'playing' || playbackState === 'paused' ? (
          <button
            type="button"
            onClick={onStopPlayback}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-frost/20 px-3 text-xs font-semibold text-powder hover:text-frost"
          >
            <Square className="h-3 w-3" aria-hidden="true" />
            <span>Stop Audio</span>
          </button>
        ) : null}

        <button
          type="button"
          onClick={onResetConversation}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-frost/20 px-3 text-xs font-semibold text-powder hover:text-frost"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reset Session</span>
        </button>

        {hasActiveMic || state === 'ready' || state === 'recording' ? (
          <button
            type="button"
            onClick={onEndConversation}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-coral/40 px-3 text-xs font-semibold text-coral hover:bg-coral/15"
          >
            <PhoneOff className="h-3.5 w-3.5" aria-hidden="true" />
            <span>End Conversation</span>
          </button>
        ) : null}
      </div>

      {/* Volume Slider */}
      <div className="flex items-center gap-2.5 text-xs text-powder">
        <Volume2 className="h-4 w-4 shrink-0 text-powder" aria-hidden="true" />
        <label htmlFor="voice-ai-volume" className="text-[11px] font-semibold">
          Playback Volume
        </label>
        <input
          id="voice-ai-volume"
          type="range"
          min={0}
          max={100}
          value={Math.round(volume * 100)}
          onChange={(e) => onVolumeChange(Number(e.target.value) / 100)}
          className="h-1.5 w-32 accent-coral"
        />
        <span className="font-mono text-[11px] text-frost">{Math.round(volume * 100)}%</span>
      </div>
    </div>
  );
}
