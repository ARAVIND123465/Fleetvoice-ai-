import { useState, type FormEvent } from 'react';
import { PlusCircle } from 'lucide-react';
import type { CallCampaign, CampaignType } from '@/types/campaign.types';
import type { VoiceLanguage } from '@/types/onboarding.types';
import type { VoiceAgent } from '@/types/voiceAgent.types';
import { buttonVariants } from '@/components/ui/buttonVariants';
import { cn } from '@/lib/utils';

const CAMPAIGN_TYPES: ReadonlyArray<CampaignType> = [
  'Daily driver check-ins',
  'Shipment status collection',
  'Warehouse arrival confirmation',
  'Delivery confirmation',
  'Customer ETA updates',
];

interface CampaignConfigurationFormProps {
  workspaceId: string;
  agents: ReadonlyArray<VoiceAgent>;
  initialCampaign?: CallCampaign | null;
  onSave: (campaign: CallCampaign) => void;
  onCancel?: () => void;
}

export function CampaignConfigurationForm({
  workspaceId,
  agents,
  initialCampaign = null,
  onSave,
  onCancel,
}: CampaignConfigurationFormProps): JSX.Element {
  const [name, setName] = useState(initialCampaign?.name ?? '');
  const [campaignType, setCampaignType] = useState<CampaignType>(
    initialCampaign?.campaignType ?? 'Daily driver check-ins',
  );
  const [agentId, setAgentId] = useState(
    initialCampaign?.assignedAgentId ?? agents[0]?.id ?? 'agt-checkin-02',
  );
  const [targetDriverGroup, setTargetDriverGroup] = useState(
    initialCampaign?.targetDriverGroup ?? 'Regional Corridor Drivers',
  );
  const [preferredLanguage, setPreferredLanguage] = useState<VoiceLanguage>(
    initialCampaign?.preferredLanguage ?? 'English',
  );
  const [scheduleLabel, setScheduleLabel] = useState(
    initialCampaign?.scheduleLabel ?? 'Daily at 09:00 & 17:00',
  );
  const [timeZone, setTimeZone] = useState(
    initialCampaign?.timeZone ?? 'Asia/Kolkata (IST, UTC+05:30)',
  );
  const [retryPreferences, setRetryPreferences] = useState(
    initialCampaign?.retryPreferences ?? 'Max 2 retries · 15m interval (Simulated)',
  );
  const [operatingHours, setOperatingHours] = useState(
    initialCampaign?.operatingHours ?? '06:00 – 22:00 IST',
  );
  const [consentRequirement, setConsentRequirement] = useState(
    initialCampaign?.consentRequirement ?? 'Play automated recording consent notice at start',
  );
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (name.trim().length < 4) {
      setError('Campaign name must be at least 4 characters.');
      return;
    }
    setError(null);
    const chosenAgent = agents.find((a) => a.id === agentId);
    onSave({
      id: initialCampaign?.id ?? `cmp-${Date.now().toString().slice(-4)}`,
      workspaceId,
      name: name.trim(),
      campaignType,
      assignedAgentId: agentId,
      assignedAgentName: chosenAgent?.name ?? 'FleetVoice Check-In Agent',
      targetDriverGroup: targetDriverGroup.trim(),
      preferredLanguage,
      scheduleLabel: scheduleLabel.trim(),
      timeZone: timeZone.trim(),
      retryPreferences: retryPreferences.trim(),
      operatingHours: operatingHours.trim(),
      consentRequirement: consentRequirement.trim(),
      status: initialCampaign?.status ?? 'Draft',
      simulatedTargetCount: initialCampaign?.simulatedTargetCount ?? 15,
      lastUpdated: 'Just now (Simulated)',
    });
    if (!initialCampaign) {
      setName('');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="fv-card space-y-4 p-5">
      <div className="border-b border-navy/10 pb-3">
        <h2 className="font-display text-lg font-semibold text-navy">
          {initialCampaign ? `Edit Campaign: ${initialCampaign.name}` : 'Create Simulated Campaign'}
        </h2>
        <p className="text-xs text-navy-muted">
          Frontend configuration preview only. Does not schedule bulk calls or dial drivers.
        </p>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-xl bg-coral-soft p-2.5 text-xs font-semibold text-coral-ink"
        >
          {error}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label
            htmlFor="cmp-name"
            className="block text-[11px] font-bold uppercase tracking-wider text-navy-muted"
          >
            Campaign Name *
          </label>
          <input
            id="cmp-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Salem Evening Check-In Batch"
            className="mt-1 min-h-[38px] w-full rounded-xl border border-navy/15 bg-frost px-3 text-xs text-navy"
          />
        </div>

        <div>
          <label
            htmlFor="cmp-type"
            className="block text-[11px] font-bold uppercase tracking-wider text-navy-muted"
          >
            Campaign Type
          </label>
          <select
            id="cmp-type"
            value={campaignType}
            onChange={(e) => setCampaignType(e.target.value as CampaignType)}
            className="mt-1 min-h-[38px] w-full rounded-xl border border-navy/15 bg-frost px-3 text-xs font-semibold text-navy"
          >
            {CAMPAIGN_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="cmp-agent"
            className="block text-[11px] font-bold uppercase tracking-wider text-navy-muted"
          >
            Assigned Voice Agent
          </label>
          <select
            id="cmp-agent"
            value={agentId}
            onChange={(e) => setAgentId(e.target.value)}
            className="mt-1 min-h-[38px] w-full rounded-xl border border-navy/15 bg-frost px-3 text-xs font-semibold text-navy"
          >
            {agents.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="cmp-group"
            className="block text-[11px] font-bold uppercase tracking-wider text-navy-muted"
          >
            Target Driver Group (Mock)
          </label>
          <input
            id="cmp-group"
            type="text"
            value={targetDriverGroup}
            onChange={(e) => setTargetDriverGroup(e.target.value)}
            className="mt-1 min-h-[38px] w-full rounded-xl border border-navy/15 bg-frost px-3 text-xs text-navy"
          />
        </div>

        <div>
          <label
            htmlFor="cmp-lang"
            className="block text-[11px] font-bold uppercase tracking-wider text-navy-muted"
          >
            Preferred Language
          </label>
          <select
            id="cmp-lang"
            value={preferredLanguage}
            onChange={(e) => setPreferredLanguage(e.target.value as VoiceLanguage)}
            className="mt-1 min-h-[38px] w-full rounded-xl border border-navy/15 bg-frost px-3 text-xs font-semibold text-navy"
          >
            {(['English', 'Tamil', 'Hindi', 'Kannada'] as const).map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="cmp-schedule"
            className="block text-[11px] font-bold uppercase tracking-wider text-navy-muted"
          >
            Schedule &amp; Time Zone
          </label>
          <input
            id="cmp-schedule"
            type="text"
            value={scheduleLabel}
            onChange={(e) => setScheduleLabel(e.target.value)}
            className="mt-1 min-h-[38px] w-full rounded-xl border border-navy/15 bg-frost px-3 text-xs text-navy"
          />
        </div>

        <div>
          <label
            htmlFor="cmp-tz"
            className="block text-[11px] font-bold uppercase tracking-wider text-navy-muted"
          >
            Time Zone
          </label>
          <input
            id="cmp-tz"
            type="text"
            value={timeZone}
            onChange={(e) => setTimeZone(e.target.value)}
            className="mt-1 min-h-[38px] w-full rounded-xl border border-navy/15 bg-frost px-3 text-xs text-navy"
          />
        </div>

        <div>
          <label
            htmlFor="cmp-retry"
            className="block text-[11px] font-bold uppercase tracking-wider text-navy-muted"
          >
            Retry Preferences
          </label>
          <input
            id="cmp-retry"
            type="text"
            value={retryPreferences}
            onChange={(e) => setRetryPreferences(e.target.value)}
            className="mt-1 min-h-[38px] w-full rounded-xl border border-navy/15 bg-frost px-3 text-xs text-navy"
          />
        </div>

        <div>
          <label
            htmlFor="cmp-hours"
            className="block text-[11px] font-bold uppercase tracking-wider text-navy-muted"
          >
            Operating Hours
          </label>
          <input
            id="cmp-hours"
            type="text"
            value={operatingHours}
            onChange={(e) => setOperatingHours(e.target.value)}
            className="mt-1 min-h-[38px] w-full rounded-xl border border-navy/15 bg-frost px-3 text-xs text-navy"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="cmp-consent"
          className="block text-[11px] font-bold uppercase tracking-wider text-navy-muted"
        >
          Consent Requirements
        </label>
        <input
          id="cmp-consent"
          type="text"
          value={consentRequirement}
          onChange={(e) => setConsentRequirement(e.target.value)}
          className="mt-1 min-h-[38px] w-full rounded-xl border border-navy/15 bg-frost px-3 text-xs text-navy"
        />
      </div>

      <div className="flex flex-wrap justify-end gap-2">
        {onCancel ? (
          <button
            type="button"
            onClick={onCancel}
            className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
          >
            Cancel
          </button>
        ) : null}
        <button type="submit" className="btn-primary gap-1.5 text-xs">
          <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
          {initialCampaign ? 'Update Campaign (Sim)' : 'Save Campaign Preview'}
        </button>
      </div>
    </form>
  );
}
