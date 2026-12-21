import { cn } from '@/lib/utils';
import {
  type LanguageSelectionMode,
  type LanguagesListApiResponse,
  MULTILINGUAL_LANGUAGE_OPTIONS,
  type SelectableLanguageCode,
} from '../types/language.types';
import type { VoiceLanguageCode, VoiceProfileInfo } from '../types/voice.types';
import { formatLanguageDisplayName } from '../utils/audio';

interface LanguageSelectorProps {
  language: SelectableLanguageCode;
  voiceProfile: string;
  availableVoices: ReadonlyArray<VoiceProfileInfo>;
  disabled: boolean;
  selectionMode?: LanguageSelectionMode;
  allowAutoDetect?: boolean;
  detectedLanguage?: string | null;
  detectedProbability?: number | null;
  mixedLanguageDetected?: boolean;
  confirmationRequired?: boolean;
  unsupportedNotice?: string | null;
  languageCatalog?: LanguagesListApiResponse | null;
  onLanguageChange: (lang: SelectableLanguageCode) => void;
  onVoiceProfileChange: (profileId: string) => void;
  onConfirmDetectedLanguage?: (lang: VoiceLanguageCode) => void;
}

export function LanguageSelector({
  language,
  voiceProfile,
  availableVoices,
  disabled,
  selectionMode,
  allowAutoDetect = true,
  detectedLanguage = null,
  detectedProbability = null,
  mixedLanguageDetected = false,
  confirmationRequired = false,
  unsupportedNotice = null,
  languageCatalog = null,
  onLanguageChange,
  onVoiceProfileChange,
  onConfirmDetectedLanguage,
}: LanguageSelectorProps): JSX.Element {
  const options = allowAutoDetect
    ? MULTILINGUAL_LANGUAGE_OPTIONS
    : MULTILINGUAL_LANGUAGE_OPTIONS.filter((opt) => opt.code !== 'auto');

  const activeVoiceMeta = availableVoices.find((v) => v.profile_id === voiceProfile);
  const effectiveCode = language === 'auto' ? detectedLanguage : language;
  const voiceSupportsLanguage =
    !activeVoiceMeta ||
    !effectiveCode ||
    effectiveCode === 'auto' ||
    activeVoiceMeta.supported_languages.includes(effectiveCode);

  const catalogEntry =
    effectiveCode && languageCatalog
      ? languageCatalog.languages.find((item) => item.code === effectiveCode)
      : undefined;
  const textOnlyCapability = catalogEntry?.availability_status === 'text_only';

  return (
    <div className="space-y-3 rounded-2xl border border-frost/15 bg-surface/5 p-3.5 font-sans">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="block text-[11px] font-bold uppercase tracking-wider text-powder">
            Conversation Language
          </span>
          {selectionMode ? (
            <span className="rounded-full border border-powder/30 bg-surface/10 px-2 py-0.5 font-mono text-[10px] text-powder">
              {selectionMode === 'auto' ? 'Auto Detect Active' : 'Manual Selection'}
            </span>
          ) : null}
        </div>

        <div
          role="group"
          aria-label="Select conversation language"
          className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3"
        >
          {options.map((opt) => {
            const selected = opt.code === language;
            return (
              <button
                key={opt.code}
                type="button"
                disabled={disabled}
                aria-pressed={selected}
                onClick={() => onLanguageChange(opt.code)}
                className={cn(
                  'min-h-[38px] rounded-xl border px-2.5 py-1.5 text-left text-xs transition-colors',
                  selected
                    ? 'border-coral bg-coral font-bold text-navy'
                    : 'border-frost/20 bg-navy-mid text-frost hover:border-powder',
                  disabled && 'cursor-not-allowed opacity-60',
                )}
              >
                <span className="block leading-tight">{opt.nativeLabel}</span>
              </button>
            );
          })}
        </div>

        {detectedLanguage || mixedLanguageDetected ? (
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px]">
            {detectedLanguage ? (
              <span
                data-testid="detected-language-badge"
                className="rounded-md border border-powder/35 bg-powder/10 px-2 py-0.5 font-medium text-powder"
              >
                Detected: {formatLanguageDisplayName(detectedLanguage)}
                {detectedProbability !== null ? ` (${Math.round(detectedProbability * 100)}%)` : ''}
              </span>
            ) : null}
            {mixedLanguageDetected ? (
              <span
                data-testid="mixed-language-badge"
                className="rounded-md border border-coral/40 bg-coral/15 px-2 py-0.5 font-semibold text-coral"
              >
                Mixed Language Detected
              </span>
            ) : null}
          </div>
        ) : null}

        {confirmationRequired && detectedLanguage ? (
          <div
            role="status"
            className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-coral/40 bg-coral/10 px-3 py-2 text-[11px] text-frost"
          >
            <span>
              Low-confidence detection for{' '}
              <strong>{formatLanguageDisplayName(detectedLanguage)}</strong>. Continue with previous
              language or confirm switch?
            </span>
            {onConfirmDetectedLanguage &&
            (detectedLanguage === 'en-IN' ||
              detectedLanguage === 'ta-IN' ||
              detectedLanguage === 'hi-IN' ||
              detectedLanguage === 'kn-IN') ? (
              <button
                type="button"
                onClick={() => onConfirmDetectedLanguage(detectedLanguage)}
                className="rounded-lg bg-coral px-2.5 py-1 text-[11px] font-bold text-navy hover:opacity-90"
              >
                Confirm {formatLanguageDisplayName(detectedLanguage)}
              </button>
            ) : null}
          </div>
        ) : null}

        {unsupportedNotice ? (
          <p role="alert" className="mt-2 text-[11px] leading-snug text-coral">
            {unsupportedNotice}
          </p>
        ) : null}
      </div>

      <div>
        <label
          htmlFor="voice-ai-profile-select"
          className="block text-[11px] font-bold uppercase tracking-wider text-powder"
        >
          Voice Profile
        </label>
        <select
          id="voice-ai-profile-select"
          aria-label="Select assistant voice profile"
          disabled={disabled}
          value={voiceProfile}
          onChange={(e) => onVoiceProfileChange(e.target.value)}
          className="mt-1.5 min-h-[38px] w-full rounded-xl border border-frost/20 bg-navy-mid px-3 text-xs font-semibold text-frost disabled:cursor-not-allowed disabled:opacity-60"
        >
          {availableVoices.length > 0 ? (
            availableVoices.map((voice) => (
              <option key={voice.profile_id} value={voice.profile_id}>
                {voice.display_name} ({voice.availability})
              </option>
            ))
          ) : (
            <option value="logistics_assistant">Professional Logistics Assistant</option>
          )}
        </select>

        {!voiceSupportsLanguage && activeVoiceMeta ? (
          <p className="mt-1 text-[11px] text-coral">
            Active TTS model for this voice does not list {effectiveCode} support; reply will fall
            back to multilingual routing or text safely.
          </p>
        ) : textOnlyCapability && catalogEntry ? (
          <p className="mt-1 text-[11px] text-coral">
            Voice unavailable for {catalogEntry.display_name} right now (
            {catalogEntry.fallback_behavior}).
          </p>
        ) : null}
      </div>
    </div>
  );
}
