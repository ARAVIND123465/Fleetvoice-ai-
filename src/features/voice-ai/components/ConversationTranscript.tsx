import { RefreshCw, Volume2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { VoiceTranscriptEntry } from '../types/voice.types';

interface ConversationTranscriptProps {
  messages: ReadonlyArray<VoiceTranscriptEntry>;
  isProcessing: boolean;
  onPlayEntryAudio: (entry: VoiceTranscriptEntry) => void;
  onRetryEntryAudio: (messageId: string) => void;
}

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export function ConversationTranscript({
  messages,
  isProcessing,
  onPlayEntryAudio,
  onRetryEntryAudio,
}: ConversationTranscriptProps): JSX.Element {
  return (
    <div aria-live="polite" aria-label="Live voice conversation transcript" className="space-y-3">
      {messages.length === 0 ? (
        <div className="rounded-xl border border-frost/15 bg-surface/5 p-6 text-center text-xs text-powder">
          Grant microphone access cleanly using the consent box and press{' '}
          <strong className="text-frost">Start Conversation</strong>, or type a message below if you
          prefer text mode.
        </div>
      ) : (
        messages.map((msg) => (
          <div
            key={msg.id}
            className={cn(
              'rounded-xl border p-3.5 text-xs',
              msg.role === 'assistant'
                ? 'border-frost/15 bg-surface/10 text-frost'
                : 'border-coral/35 bg-coral/15 text-frost',
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider text-powder">
              <div className="flex items-center gap-2">
                <span>{msg.role === 'assistant' ? 'FleetVoice AI' : 'Driver / Caller'}</span>
                <span className="rounded bg-surface/10 px-1.5 py-0.5 font-mono text-[9px] text-frost">
                  {msg.language}
                </span>
                {msg.mixedLanguage ? (
                  <span className="rounded bg-coral/20 px-1.5 py-0.5 font-mono text-[9px] text-coral">
                    Mixed
                  </span>
                ) : null}
              </div>
              <div className="flex items-center gap-2">
                {msg.latencyMs !== null ? (
                  <span className="font-mono text-[9px] text-powder">{msg.latencyMs}ms</span>
                ) : null}
                <span>{formatTime(msg.timestampIso)}</span>
              </div>
            </div>

            {/* Safe text rendering with Unicode font stack — never executes HTML */}
            <p className="mt-1.5 whitespace-pre-wrap font-sans leading-relaxed text-frost">
              {msg.text}
            </p>

            {msg.role === 'assistant' ? (
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                {msg.audioAvailable && msg.audioBase64 ? (
                  <button
                    type="button"
                    onClick={() => onPlayEntryAudio(msg)}
                    className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-frost/20 bg-surface/10 px-2.5 text-[11px] font-semibold text-frost hover:bg-surface/20"
                  >
                    <Volume2 className="h-3 w-3 text-powder" aria-hidden="true" />
                    <span>Play Audio</span>
                  </button>
                ) : msg.ttsErrorCode ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md border border-coral/35 bg-coral/15 px-2 py-0.5 font-mono text-[10px] text-coral">
                      Audio unavailable ({msg.ttsErrorCode})
                    </span>
                    <button
                      type="button"
                      disabled={isProcessing}
                      onClick={() => onRetryEntryAudio(msg.id)}
                      className="inline-flex min-h-[28px] items-center gap-1 rounded-lg border border-powder/40 bg-powder/15 px-2 text-[11px] font-semibold text-powder hover:bg-powder/25 disabled:opacity-50"
                    >
                      <RefreshCw className="h-3 w-3" aria-hidden="true" />
                      <span>Retry Audio</span>
                    </button>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        ))
      )}

      {isProcessing ? (
        <div className="rounded-xl border border-powder/30 bg-powder/10 px-3.5 py-2.5 text-xs text-powder">
          Processing request with FleetVoice backend…
        </div>
      ) : null}
    </div>
  );
}
