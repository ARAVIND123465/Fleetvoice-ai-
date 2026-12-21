import { cn } from '@/lib/utils';
import type { RealtimeTranscriptEntry } from '../types/realtime.types';

interface LiveTranscriptProps {
  entries: ReadonlyArray<RealtimeTranscriptEntry>;
  partialUserText: string;
  streamingAssistantText: string;
}

function formatClock(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export function LiveTranscript({
  entries,
  partialUserText,
  streamingAssistantText,
}: LiveTranscriptProps): JSX.Element {
  const hasContent =
    entries.length > 0 ||
    partialUserText.trim().length > 0 ||
    streamingAssistantText.trim().length > 0;

  return (
    <div
      aria-live="polite"
      aria-label="Real-time voice conversation transcript"
      className="space-y-2.5"
    >
      {!hasContent ? (
        <div className="rounded-xl border border-frost/15 bg-surface/5 p-6 text-center text-xs text-powder">
          Accept the safety notice and click{' '}
          <strong className="text-frost">Start Realtime Session</strong>. Speak naturally in short
          phrases — pause ~1.5s for automatic VAD turn detection.
        </div>
      ) : null}

      {entries.map((entry) => (
        <div
          key={entry.id}
          className={cn(
            'rounded-xl border p-3.5 text-xs',
            entry.role === 'assistant'
              ? 'border-frost/15 bg-surface/10 text-frost'
              : 'border-coral/35 bg-coral/15 text-frost',
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider text-powder">
            <div className="flex items-center gap-2">
              <span>{entry.role === 'assistant' ? 'FleetVoice AI' : 'Driver / Caller'}</span>
              <span className="rounded bg-surface/10 px-1.5 py-0.5 font-mono text-[9px] text-frost">
                {entry.language}
              </span>
              {entry.mixedLanguage ? (
                <span className="rounded bg-coral/20 px-1.5 py-0.5 font-mono text-[9px] text-coral">
                  Mixed
                </span>
              ) : null}
              {entry.interrupted ? (
                <span className="rounded bg-coral/25 px-1.5 py-0.5 text-[9px] text-coral">
                  Interrupted
                </span>
              ) : null}
            </div>
            <span>{formatClock(entry.timestampIso)}</span>
          </div>

          <p className="mt-1.5 whitespace-pre-wrap font-sans leading-relaxed text-frost">
            {entry.text}
          </p>

          {entry.ttsErrorCode ? (
            <span className="mt-2 inline-block rounded border border-coral/35 bg-coral/15 px-2 py-0.5 font-mono text-[10px] text-coral">
              Streamed audio unavailable ({entry.ttsErrorCode})
            </span>
          ) : null}
        </div>
      ))}

      {partialUserText.trim() ? (
        <div className="rounded-xl border border-dashed border-coral/50 bg-coral/10 p-3 text-xs text-frost">
          <span className="block text-[10px] font-bold uppercase tracking-wider text-coral">
            Hearing your voice (partial)
          </span>
          <p className="mt-1 leading-relaxed">{partialUserText}</p>
        </div>
      ) : null}

      {streamingAssistantText.trim() ? (
        <div className="rounded-xl border border-dashed border-powder/50 bg-powder/10 p-3 text-xs text-frost">
          <span className="block text-[10px] font-bold uppercase tracking-wider text-powder">
            FleetVoice AI (streaming…)
          </span>
          <p className="mt-1 leading-relaxed">{streamingAssistantText}</p>
        </div>
      ) : null}
    </div>
  );
}
