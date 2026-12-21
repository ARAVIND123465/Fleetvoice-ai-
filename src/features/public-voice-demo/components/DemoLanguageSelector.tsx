import { Globe2, Sparkles } from 'lucide-react';
import {
  type LanguageSelectionMode,
  MULTILINGUAL_LANGUAGE_OPTIONS,
  type SelectableLanguageCode,
} from '@/features/voice-ai/types/language.types';
import type { VoiceLanguageCode } from '@/features/voice-ai/types/voice.types';
import { formatLanguageDisplayName } from '@/features/voice-ai/utils/audio';
import { cn } from '@/lib/utils';

interface DemoLanguageSelectorProps {
  language: SelectableLanguageCode;
  selectionMode: LanguageSelectionMode;
  activeResponseLanguage: VoiceLanguageCode;
  detectedLanguage: string | null;
  detectedProbability: number | null;
  mixedLanguageDetected: boolean;
  confirmationRequired: boolean;
  unsupportedNotice: string | null;
  disabled?: boolean;
  onLanguageChange: (lang: SelectableLanguageCode) => void;
  onConfirmDetectedLanguage?: (lang: VoiceLanguageCode) => void;
}

export function DemoLanguageSelector({
  language,
  selectionMode,
  activeResponseLanguage,
  detectedLanguage,
  detectedProbability,
  mixedLanguageDetected,
  confirmationRequired,
  unsupportedNotice,
  disabled = false,
  onLanguageChange,
  onConfirmDetectedLanguage,
}: DemoLanguageSelectorProps): JSX.Element {
  const confidencePct =
    typeof detectedProbability === 'number' && detectedProbability > 0
      ? Math.round(detectedProbability * 100)
      : null;

  return (
    <div className="space-y-2.5 rounded-2xl border border-frost/15 bg-surface/5 p-3 font-sans">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-powder">
          <Globe2 className="h-3.5 w-3.5 text-coral" aria-hidden="true" />
          <span>Language</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
          <span className="rounded-full border border-powder/25 bg-surface/10 px-2 py-0.5 font-mono text-powder">
            {selectionMode === 'auto' ? 'Auto Detect' : 'Manual Lock'}
          </span>
          {detectedLanguage ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-coral/35 bg-coral/15 px-2 py-0.5 font-mono text-frost">
              <Sparkles className="h-2.5 w-2.5 text-coral" aria-hidden="true" />
              Detected: {formatLanguageDisplayName(detectedLanguage)}
              {confidencePct !== null ? ` (${confidencePct}%)` : ''}
            </span>
          ) : null}
          {mixedLanguageDetected ? (
            <span className="rounded-full border border-powder/35 bg-powder/15 px-2 py-0.5 font-mono text-frost">
              Mixed-language
            </span>
          ) : null}
        </div>
      </div>

      <div
        role="group"
        aria-label="Choose demonstration language"
        className="grid grid-cols-2 gap-1.5 sm:grid-cols-5"
      >
        {MULTILINGUAL_LANGUAGE_OPTIONS.map((opt) => {
          const selected = opt.code === language;
          return (
            <button
              key={opt.code}
              type="button"
              disabled={disabled}
              aria-pressed={selected}
              onClick={() => onLanguageChange(opt.code)}
              className={cn(
                'min-h-[38px] rounded-xl border px-2 py-1.5 text-left text-[11px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral',
                selected
                  ? 'border-coral bg-coral font-bold text-navy'
                  : 'border-frost/20 bg-navy-mid text-frost hover:border-powder',
                disabled && 'cursor-not-allowed opacity-60',
              )}
            >
              <span className="block truncate leading-tight">{opt.nativeLabel}</span>
            </button>
          );
        })}
      </div>

      {confirmationRequired && detectedLanguage && onConfirmDetectedLanguage ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-coral/35 bg-coral/10 px-2.5 py-2 text-[11px] text-frost">
          <span>Switch active replies to {formatLanguageDisplayName(detectedLanguage)}?</span>
          <button
            type="button"
            onClick={() =>
              onConfirmDetectedLanguage(
                (detectedLanguage.startsWith('ta')
                  ? 'ta-IN'
                  : detectedLanguage.startsWith('hi')
                    ? 'hi-IN'
                    : detectedLanguage.startsWith('kn')
                      ? 'kn-IN'
                      : 'en-IN') as VoiceLanguageCode,
              )
            }
            className="rounded-lg bg-coral px-2.5 py-1 text-[11px] font-bold text-navy hover:opacity-90"
          >
            Confirm Language
          </button>
        </div>
      ) : null}

      {unsupportedNotice ? (
        <p className="rounded-xl border border-coral/30 bg-coral/10 px-2.5 py-1.5 text-[11px] text-frost">
          {unsupportedNotice}
        </p>
      ) : (
        <p className="text-[11px] text-powder/80">
          Active reply voice:{' '}
          <strong className="text-frost">
            {formatLanguageDisplayName(activeResponseLanguage)}
          </strong>
          {' · '}You can switch languages cleanly between turns.
        </p>
      )}
    </div>
  );
}
