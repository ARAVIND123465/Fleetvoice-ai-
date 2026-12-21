import { Play, Sparkles } from 'lucide-react';
import { formatLanguageDisplayName } from '@/features/voice-ai/utils/audio';
import { cn } from '@/lib/utils';
import {
  type DemoScenarioOption,
  type DemoTranscriptMessage,
  PUBLIC_DEMO_SCENARIOS,
} from '../types/demo.types';

interface DemoConversationTranscriptProps {
  messages: ReadonlyArray<DemoTranscriptMessage>;
  partialUserText: string;
  streamingAssistantText: string;
  scenariosDisabled: boolean;
  onSelectScenario: (scenario: DemoScenarioOption) => void;
  onReplayAudio: (entry: DemoTranscriptMessage) => void;
}

function formatClock(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export function DemoConversationTranscript({
  messages,
  partialUserText,
  streamingAssistantText,
  scenariosDisabled,
  onSelectScenario,
  onReplayAudio,
}: DemoConversationTranscriptProps): JSX.Element {
  const hasContent =
    messages.length > 0 ||
    partialUserText.trim().length > 0 ||
    streamingAssistantText.trim().length > 0;

  return (
    <div
      aria-live="polite"
      aria-label="Live demonstration conversation transcript"
      className="max-h-[250px] space-y-2.5 overflow-y-auto rounded-2xl border border-frost/15 bg-navy-mid/70 p-3 pr-2"
    >
      {!hasContent ? (
        <div className="space-y-2.5">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-powder">
            <Sparkles className="h-3.5 w-3.5 text-coral" aria-hidden="true" />
            <span>Try asking about a logistics scenario</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PUBLIC_DEMO_SCENARIOS.map((scenario) => (
              <button
                key={scenario.id}
                type="button"
                disabled={scenariosDisabled}
                onClick={() => onSelectScenario(scenario)}
                className="rounded-xl border border-frost/20 bg-surface/10 px-2.5 py-1.5 text-left text-[11px] text-frost transition-colors hover:border-coral hover:bg-coral/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral disabled:cursor-not-allowed disabled:opacity-50"
              >
                {scenario.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {messages.map((entry) => (
        <div
          key={entry.id}
          className={cn(
            'rounded-xl border p-3 text-xs',
            entry.role === 'assistant'
              ? 'border-frost/15 bg-surface/10 text-frost'
              : 'border-coral/35 bg-coral/15 text-frost',
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider text-powder">
            <div className="flex flex-wrap items-center gap-1.5">
              <span>{entry.role === 'assistant' ? 'FleetVoice AI' : 'You'}</span>
              <span className="rounded bg-surface/10 px-1.5 py-0.5 font-mono text-[9px] text-frost">
                {formatLanguageDisplayName(entry.language)}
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

          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            {entry.audioBase64 && entry.audioMimeType ? (
              <button
                type="button"
                onClick={() => onReplayAudio(entry)}
                className="inline-flex items-center gap-1 rounded-lg border border-powder/30 bg-surface/10 px-2 py-0.5 text-[10px] font-semibold text-powder hover:border-coral hover:text-frost"
              >
                <Play className="h-2.5 w-2.5" aria-hidden="true" />
                Replay Audio
              </button>
            ) : null}
            {entry.ttsErrorCode ? (
              <span className="rounded border border-coral/30 bg-coral/15 px-2 py-0.5 font-mono text-[10px] text-coral">
                Text fallback ({entry.ttsErrorCode})
              </span>
            ) : null}
          </div>
        </div>
      ))}

      {partialUserText.trim() ? (
        <div className="rounded-xl border border-dashed border-coral/50 bg-coral/10 p-2.5 text-xs text-frost">
          <span className="block text-[10px] font-bold uppercase tracking-wider text-coral">
            Hearing your speech…
          </span>
          <p className="mt-1 leading-relaxed">{partialUserText}</p>
        </div>
      ) : null}

      {streamingAssistantText.trim() ? (
        <div className="rounded-xl border border-dashed border-powder/50 bg-powder/10 p-2.5 text-xs text-frost">
          <span className="block text-[10px] font-bold uppercase tracking-wider text-powder">
            FleetVoice AI (responding…)
          </span>
          <p className="mt-1 leading-relaxed">{streamingAssistantText}</p>
        </div>
      ) : null}
    </div>
  );
}
