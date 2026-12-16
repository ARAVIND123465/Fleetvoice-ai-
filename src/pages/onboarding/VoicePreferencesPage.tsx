import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import {
  COMMUNICATION_CHANNEL_OPTIONS,
  ESCALATION_PREFERENCE_OPTIONS,
  OPERATING_HOURS_OPTIONS,
  RECORDING_CONSENT_OPTIONS,
  VOICE_LANGUAGE_OPTIONS,
  VOICE_USE_CASE_OPTIONS,
} from '@/data/onboarding.mock';
import { useDocumentTitle } from '@/hooks';
import { OnboardingLayout } from '@/layouts/OnboardingLayout';
import { voicePreferencesSchema } from '@/schemas/onboarding.schema';
import { useOnboardingStore } from '@/stores/onboarding.store';
import type { VoiceLanguage, VoicePreferencesData, VoiceUseCase } from '@/types/onboarding.types';
import { LanguageSelectionCard } from '@/components/onboarding/LanguageSelectionCard';
import { MultiSelectField } from '@/components/onboarding/MultiSelectField';
import { OnboardingFooter } from '@/components/onboarding/OnboardingFooter';
import { UseCaseCard } from '@/components/onboarding/UseCaseCard';
import { Badge } from '@/components/ui/badge';

const SAMPLE_GREETING: Record<VoiceLanguage, string> = {
  English: 'Hello, verifying driver ID and shipment status for your active route.',
  Tamil: 'வணக்கம், உங்கள் சரக்கு மற்றும் வாகன நிலையை உறுதிப்படுத்த அழைக்கிறேன்.',
  Hindi: 'नमस्ते, आपके शिपमेंट और वाहन की स्थिति की पुष्टि करने के लिए कॉल कर रहा हूँ।',
  Kannada: 'ನಮಸ್ಕಾರ, ನಿಮ್ಮ ಸಾಗಣೆ ಮತ್ತು ವಾಹನದ ಸ್ಥಿತಿಯನ್ನು ದೃಢೀಕರಿಸಲು ಕರೆ ಮಾಡುತ್ತಿದ್ದೇನೆ.',
};

export default function VoicePreferencesPage(): JSX.Element {
  useDocumentTitle('Onboarding · Voice AI Preferences');
  const navigate = useNavigate();

  const voicePreferences = useOnboardingStore((s) => s.voicePreferences);
  const setVoicePreferences = useOnboardingStore((s) => s.setVoicePreferences);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<VoicePreferencesData>({
    resolver: zodResolver(voicePreferencesSchema),
    defaultValues: voicePreferences,
  });

  const live = watch();

  const handleToggleLanguage = (lang: VoiceLanguage): void => {
    const exists = live.languages.includes(lang);
    const next = exists
      ? live.languages.filter((item) => item !== lang)
      : [...live.languages, lang];

    setValue('languages', next, { shouldValidate: true });
    if (next.length > 0 && !next.includes(live.defaultLanguage)) {
      setValue('defaultLanguage', next[0], { shouldValidate: true });
    }
  };

  const handleToggleUseCase = (useCase: VoiceUseCase): void => {
    const exists = live.useCases.includes(useCase);
    const next = exists
      ? live.useCases.filter((item) => item !== useCase)
      : [...live.useCases, useCase];
    setValue('useCases', next, { shouldValidate: true });
  };

  const onSubmit = (values: VoicePreferencesData): void => {
    setVoicePreferences(values, true);
    navigate('/onboarding/team');
  };

  return (
    <OnboardingLayout
      stepId="voice-ai"
      title="Set up Voice AI preferences"
      description="Choose supported languages, operational call use cases, escalation preferences and approval rules."
    >
      <form
        id="voice-ai-form"
        onSubmit={(e) => void handleSubmit(onSubmit)(e)}
        noValidate
        className="space-y-6"
      >
        <div>
          <span className="block text-sm font-semibold text-navy">
            Supported voice languages &amp; default language
          </span>
          <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {VOICE_LANGUAGE_OPTIONS.map((opt) => (
              <LanguageSelectionCard
                key={opt.value}
                language={opt.value}
                nativeLabel={opt.nativeLabel}
                regionNote={opt.regionNote}
                selected={live.languages.includes(opt.value)}
                isDefault={live.defaultLanguage === opt.value}
                onToggle={() => handleToggleLanguage(opt.value)}
                onSetDefault={() =>
                  setValue('defaultLanguage', opt.value, { shouldValidate: true })
                }
              />
            ))}
          </div>
          {errors.languages ? (
            <p role="alert" className="mt-1.5 text-xs font-semibold text-coral-deep">
              {errors.languages.message}
            </p>
          ) : null}
          {errors.defaultLanguage ? (
            <p role="alert" className="mt-1.5 text-xs font-semibold text-coral-deep">
              {errors.defaultLanguage.message}
            </p>
          ) : null}
        </div>

        <div>
          <span className="block text-sm font-semibold text-navy">Operational use cases</span>
          <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {VOICE_USE_CASE_OPTIONS.map((item) => (
              <UseCaseCard
                key={item.value}
                useCase={item.value}
                summary={item.summary}
                selected={live.useCases.includes(item.value)}
                onToggle={() => handleToggleUseCase(item.value)}
              />
            ))}
          </div>
          {errors.useCases ? (
            <p role="alert" className="mt-1.5 text-xs font-semibold text-coral-deep">
              {errors.useCases.message}
            </p>
          ) : null}
        </div>

        <MultiSelectField
          label="Communication preferences"
          options={COMMUNICATION_CHANNEL_OPTIONS}
          selected={live.communicationChannels}
          onChange={(next) => setValue('communicationChannels', next, { shouldValidate: true })}
          error={errors.communicationChannels?.message}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="escalation-pref" className="block text-sm font-semibold text-navy">
              Human escalation preference
            </label>
            <select
              id="escalation-pref"
              {...register('escalationPreference')}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-navy/20 bg-surface px-3 py-2 text-sm text-navy"
            >
              {ESCALATION_PREFERENCE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="operating-hours" className="block text-sm font-semibold text-navy">
              Business operating hours
            </label>
            <select
              id="operating-hours"
              {...register('operatingHours')}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-navy/20 bg-surface px-3 py-2 text-sm text-navy"
            >
              {OPERATING_HOURS_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="recording-consent" className="block text-sm font-semibold text-navy">
              Recording consent preference
            </label>
            <select
              id="recording-consent"
              {...register('recordingConsent')}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-navy/20 bg-surface px-3 py-2 text-sm text-navy"
            >
              {RECORDING_CONSENT_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-navy/15 bg-frost p-4">
            <input
              id="sensitive-approval"
              type="checkbox"
              {...register('requireSensitiveApproval')}
              className="h-5 w-5 accent-navy"
            />
            <label htmlFor="sensitive-approval" className="text-sm font-medium text-navy">
              Require dispatcher approval for vehicle swaps or cost-bearing recovery actions
            </label>
          </div>
        </div>

        {/* Simulated Voice Agent Preview */}
        <div className="rounded-2xl border border-navy/15 bg-frost p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy/10 pb-3">
            <h2 className="font-display text-lg font-semibold text-navy">
              Simulated voice agent preview
            </h2>
            <Badge>Simulated · No live audio</Badge>
          </div>
          <p className="mt-3 text-sm font-medium text-navy">
            &ldquo;{SAMPLE_GREETING[live.defaultLanguage]}&rdquo;
          </p>
          <p className="mt-2 text-xs text-navy-muted">
            Default language: <strong>{live.defaultLanguage}</strong> · Channels:{' '}
            {live.communicationChannels.join(', ') || 'None'} · Primary workflow:{' '}
            {live.useCases[0] || 'General dispatch'}
          </p>
        </div>
      </form>

      <OnboardingFooter
        formId="voice-ai-form"
        isSubmitting={isSubmitting}
        onBack={() => {
          setVoicePreferences(live, false);
          navigate('/onboarding/fleet');
        }}
        onSaveAndExit={() => {
          setVoicePreferences(live, false);
          navigate('/');
        }}
      />
    </OnboardingLayout>
  );
}
