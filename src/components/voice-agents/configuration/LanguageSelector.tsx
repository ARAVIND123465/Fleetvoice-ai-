import type { VoiceLanguage } from '@/types/onboarding.types';
import type { VoiceConfiguration } from '@/types/voiceAgent.types';
import { cn } from '@/lib/utils';

const SUPPORTED_LANGUAGES: ReadonlyArray<{ code: VoiceLanguage; nativeLabel: string }> = [
  { code: 'English', nativeLabel: 'English' },
  { code: 'Tamil', nativeLabel: 'தமிழ் (Tamil)' },
  { code: 'Hindi', nativeLabel: 'हिन्दी (Hindi)' },
  { code: 'Kannada', nativeLabel: 'ಕನ್ನಡ (Kannada)' },
];

interface LanguageSelectorProps {
  voice: VoiceConfiguration;
  onChange: (patch: Partial<VoiceConfiguration>) => void;
}

export function LanguageSelector({ voice, onChange }: LanguageSelectorProps): JSX.Element {
  const toggleSupported = (lang: VoiceLanguage): void => {
    const exists = voice.supportedLanguages.includes(lang);
    const next = exists
      ? voice.supportedLanguages.filter((l) => l !== lang)
      : [...voice.supportedLanguages, lang];
    if (next.length === 0) return;
    const nextDefault = next.includes(voice.defaultLanguage) ? voice.defaultLanguage : next[0];
    onChange({
      supportedLanguages: next,
      defaultLanguage: nextDefault,
    });
  };

  return (
    <div className="space-y-4">
      <div>
        <span className="block text-xs font-bold uppercase tracking-[0.08em] text-navy-muted">
          Supported Languages
        </span>
        <p className="mt-0.5 text-xs text-navy-muted">
          Enable regional languages available for outbound and inbound driver conversations.
        </p>

        <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {SUPPORTED_LANGUAGES.map((lang) => {
            const selected = voice.supportedLanguages.includes(lang.code);
            return (
              <button
                key={lang.code}
                type="button"
                role="checkbox"
                aria-checked={selected}
                onClick={() => toggleSupported(lang.code)}
                className={cn(
                  'flex min-h-[44px] items-center justify-between rounded-xl border px-3.5 text-left text-xs font-semibold transition-colors',
                  selected
                    ? 'border-navy bg-powder-soft/70 text-navy'
                    : 'border-navy/15 bg-frost/60 text-navy-muted hover:text-navy',
                )}
              >
                <span>{lang.nativeLabel}</span>
                <span className="text-[11px] font-bold">{selected ? 'Enabled' : 'Disabled'}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="agent-default-lang"
            className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
          >
            Default Conversation Language
          </label>
          <select
            id="agent-default-lang"
            value={voice.defaultLanguage}
            onChange={(e) => {
              const lang = e.target.value as VoiceLanguage;
              const nextSupported = voice.supportedLanguages.includes(lang)
                ? voice.supportedLanguages
                : [...voice.supportedLanguages, lang];
              onChange({ defaultLanguage: lang, supportedLanguages: nextSupported });
            }}
            className="mt-1.5 min-h-[40px] w-full rounded-xl border border-navy/15 bg-frost px-3 text-xs font-semibold text-navy"
          >
            {voice.supportedLanguages.map((lang) => (
              <option key={lang} value={lang}>
                {lang}
              </option>
            ))}
          </select>
        </div>

        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-navy/15 bg-frost/60 p-3">
          <span>
            <span className="block text-xs font-bold text-navy">Automatic Language Detection</span>
            <span className="block text-[11px] text-navy-muted">
              Switch response language automatically if caller replies in another supported tongue.
            </span>
          </span>
          <input
            type="checkbox"
            checked={voice.autoDetectLanguage}
            onChange={(e) => onChange({ autoDetectLanguage: e.target.checked })}
            className="h-4 w-4 accent-coral"
          />
        </label>
      </div>
    </div>
  );
}
