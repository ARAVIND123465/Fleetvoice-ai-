import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Mic, Save } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { useOrganization, usePermissions } from '@/hooks';
import { voiceAIDefaultsSchema, type VoiceAIDefaultsValues } from '@/schemas/organization.schema';
import type { VoiceLanguage } from '@/types/onboarding.types';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { SettingsNavLayout } from '@/components/settings/SettingsNavLayout';

const ALL_LANGS: ReadonlyArray<VoiceLanguage> = ['English', 'Tamil', 'Hindi', 'Kannada'];

export default function VoiceAISettingsPage(): JSX.Element {
  const { activeWorkspace, orgSettings, updateVoiceAIDefaults } = useOrganization();
  const { sessionUser, hasPermission } = usePermissions();
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  const canEdit = hasPermission('organization.update') || hasPermission('voice_agents.update');
  const defaults = orgSettings.voiceAIDefaults;

  const {
    register,
    watch,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<VoiceAIDefaultsValues>({
    resolver: zodResolver(voiceAIDefaultsSchema),
    defaultValues: { ...defaults },
  });

  const enabledLangs = watch('enabledLanguages');

  const toggleLang = (lang: VoiceLanguage) => {
    const next = enabledLangs.includes(lang)
      ? enabledLangs.filter((l) => l !== lang)
      : [...enabledLangs, lang];
    setValue('enabledLanguages', next.length > 0 ? next : [lang], { shouldValidate: true });
  };

  const onSave = (vals: VoiceAIDefaultsValues) => {
    updateVoiceAIDefaults(activeWorkspace.id, vals, sessionUser.fullName);
    setSavedBanner(
      'Saved Voice AI organization defaults. Applies to newly created agents cleanly without silently modifying existing published agents.',
    );
  };

  return (
    <PageContainer className="max-w-[1440px]">
      <SettingsNavLayout>
        <PageHeader
          eyebrow={`${activeWorkspace.organizationName} · Voice Standards`}
          title="Voice AI Organization Defaults"
          description="Set default conversation languages, duration caps, human escalation rules, and recording consent notices for newly created Voice Agents."
          badgeLabel="Integrated with Agent Studio"
          badgeTone="powder"
          actions={
            <Link to="/app/voice-agents/create" className="btn-primary text-xs">
              Create Agent with Defaults →
            </Link>
          }
        />

        {savedBanner ? (
          <div
            role="status"
            className="rounded-2xl border border-success/35 bg-success-soft px-4 py-3 text-xs font-semibold text-success"
          >
            {savedBanner}
          </div>
        ) : null}

        <form onSubmit={handleSubmit(onSave)} className="fv-card space-y-5 p-6 text-xs">
          <div className="flex items-center gap-2 border-b border-navy/10 pb-3">
            <Mic className="h-4 w-4 text-coral-deep" aria-hidden="true" />
            <strong className="font-display text-base font-semibold text-navy">
              Organization-Wide Voice &amp; Compliance Baseline (Simulated)
            </strong>
          </div>

          <div className="space-y-2">
            <span className="block font-semibold text-navy">Enabled Languages</span>
            <div className="flex flex-wrap gap-2">
              {ALL_LANGS.map((lang) => {
                const active = enabledLangs.includes(lang);
                return (
                  <button
                    key={lang}
                    type="button"
                    disabled={!canEdit}
                    onClick={() => toggleLang(lang)}
                    className={`rounded-xl px-3 py-1.5 font-semibold ${
                      active
                        ? 'bg-navy text-frost'
                        : 'border border-navy/15 bg-surface text-navy hover:bg-powder-soft'
                    }`}
                  >
                    {lang}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="space-y-1 font-semibold text-navy">
              <span>Default Conversation Language</span>
              <select
                disabled={!canEdit}
                {...register('defaultLanguage')}
                className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
              >
                {ALL_LANGS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 font-semibold text-navy">
              <span>Default Call Duration Limit (Minutes)</span>
              <input
                type="number"
                min={1}
                max={30}
                disabled={!canEdit}
                {...register('defaultCallDurationLimitMinutes')}
                className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
              />
            </label>

            <label className="space-y-1 font-semibold text-navy">
              <span>Default Voice Provider Preference</span>
              <input
                type="text"
                disabled={!canEdit}
                {...register('defaultVoiceProviderPref')}
                className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
              />
            </label>

            <label className="space-y-1 font-semibold text-navy">
              <span>Default LLM Provider Preference</span>
              <input
                type="text"
                disabled={!canEdit}
                {...register('defaultLlmProviderPref')}
                className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
              />
            </label>

            <label className="space-y-1 font-semibold text-navy sm:col-span-2">
              <span>Human Escalation Preference</span>
              <input
                type="text"
                disabled={!canEdit}
                {...register('humanEscalationPreference')}
                className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
              />
              {errors.humanEscalationPreference ? (
                <span className="block text-[11px] text-coral-deep">
                  {errors.humanEscalationPreference.message}
                </span>
              ) : null}
            </label>

            <label className="space-y-1 font-semibold text-navy sm:col-span-2">
              <span>Recording Consent Announcement</span>
              <input
                type="text"
                disabled={!canEdit}
                {...register('recordingConsentNotice')}
                className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
              />
            </label>
          </div>

          <label className="flex items-center gap-2 font-semibold text-navy">
            <input
              type="checkbox"
              disabled={!canEdit}
              {...register('requireApprovalForSensitiveActions')}
              className="accent-coral"
            />
            Require human approval for replacement vehicles, reroutes, and expense approvals on new
            agents
          </label>

          {canEdit ? (
            <div className="flex justify-end">
              <button
                type="submit"
                className="btn-primary inline-flex items-center gap-1.5 text-xs"
              >
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                Save Voice AI Defaults
              </button>
            </div>
          ) : null}
        </form>
      </SettingsNavLayout>
    </PageContainer>
  );
}
