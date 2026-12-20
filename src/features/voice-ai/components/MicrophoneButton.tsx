import { Mic, MicOff, Square } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { VoiceConversationState } from '../types/voice.types';

interface MicrophoneButtonProps {
  state: VoiceConversationState;
  isMuted: boolean;
  disabled: boolean;
  reducedMotion: boolean;
  onStartRecording: () => void;
  onStopRecording: () => void;
}

export function MicrophoneButton({
  state,
  isMuted,
  disabled,
  reducedMotion,
  onStartRecording,
  onStopRecording,
}: MicrophoneButtonProps): JSX.Element {
  const isRecording = state === 'recording';
  const isBusy =
    state === 'requesting_permission' ||
    state === 'uploading' ||
    state === 'processing' ||
    state === 'speaking' ||
    state === 'ended' ||
    state === 'idle';

  const handleClick = (): void => {
    if (isRecording) {
      onStopRecording();
    } else if (!isBusy && !disabled) {
      onStartRecording();
    }
  };

  return (
    <button
      type="button"
      disabled={(!isRecording && (isBusy || disabled)) || false}
      onClick={handleClick}
      aria-pressed={isRecording}
      aria-label={isRecording ? 'Stop recording and send audio' : 'Start recording voice message'}
      className={cn(
        'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 text-xs font-bold transition-colors focus-visible:outline-coral',
        isRecording
          ? 'bg-coral text-navy shadow-md hover:bg-coral-deep hover:text-frost'
          : 'bg-powder text-navy hover:bg-frost',
        !isRecording && (isBusy || disabled) && 'cursor-not-allowed opacity-50',
      )}
    >
      {isRecording ? (
        <>
          <span
            aria-hidden="true"
            className={cn('h-2.5 w-2.5 rounded-full bg-navy', !reducedMotion && 'animate-pulse')}
          />
          <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
          <span>Stop &amp; Send</span>
        </>
      ) : isMuted ? (
        <>
          <MicOff className="h-4 w-4" aria-hidden="true" />
          <span>Start Recording (Muted)</span>
        </>
      ) : (
        <>
          <Mic className="h-4 w-4" aria-hidden="true" />
          <span>Start Recording</span>
        </>
      )}
    </button>
  );
}
