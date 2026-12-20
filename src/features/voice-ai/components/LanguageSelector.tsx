import { cn } from '@/lib/utils';
import {
  VOICE_LANGUAGE_OPTIONS,
  type VoiceLanguageCode,
  type VoiceProfileInfo,
} from '../types/voice.types';

interface LanguageSelectorProps {
  language: VoiceLanguageCode;
  voiceProfile: string;
  availableVoices: ReadonlyArray<VoiceProfileInfo>;
  disabled: boolean;
  onLanguageChange: (lang: VoiceLanguageCode) => void;
  onVoiceProfileChange: (profileId: string) => void;
}

export function LanguageSelector({
  language,
  voiceProfile,
  availableVoices,
  disabled,
  onLanguageChange,
  onVoiceProfileChange,
}: LanguageSelectorProps): JSX.Element {
  const activeVoiceMeta = availableVoices.find((v) => v.profile_id === voiceProfile);
  const voiceSupportsLanguage =
    !activeVoiceMeta || activeVoiceMeta.supported_languages.includes(language);

  return (
    <div className="space-y-3 rounded-2xl border border-frost/15 bg-surface/5 p-3.5">
      <div>
        <span className="block text-[11px] font-bold uppercase tracking-wider text-powder">
          Conversation Language
        </span>
        <div
          role="group"
          aria-label="Select conversation language"
          className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4"
        >
          {VOICE_LANGUAGE_OPTIONS.map((opt) => {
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
            Active TTS model for this voice does not list {language} support; reply will fall back
            to text safely.
          </p>
        ) : null}
      </div>
    </div>
  );
}
