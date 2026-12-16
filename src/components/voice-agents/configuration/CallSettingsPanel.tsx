import { AlertCircle } from 'lucide-react';
import { callSettingsSchema } from '@/schemas/voiceAgent.schema';
import type { CallSettingsConfiguration } from '@/types/voiceAgent.types';

interface CallSettingsPanelProps {
  settings: CallSettingsConfiguration;
  onChange: (patch: Partial<CallSettingsConfiguration>) => void;
}

export function CallSettingsPanel({ settings, onChange }: CallSettingsPanelProps): JSX.Element {
  const validation = callSettingsSchema.safeParse(settings);
  const errors = validation.success ? [] : validation.error.issues.map((i) => i.message);

  return (
    <div className="space-y-5">
      {errors.length > 0 ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-coral-deep/30 bg-coral-soft/60 p-3.5 text-xs text-coral-ink"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <ul className="list-disc space-y-0.5 pl-4 font-semibold">
            {errors.map((err) => (
              <li key={err}>{err}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          { key: 'inboundEnabled' as const, label: 'Inbound Calls (Simulated)' },
          { key: 'outboundEnabled' as const, label: 'Outbound Calls (Simulated)' },
          { key: 'browserVoiceEnabled' as const, label: 'Browser Voice Playground' },
        ].map((channel) => (
          <label
            key={channel.key}
            className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-navy/15 bg-frost/70 p-3.5 text-xs font-semibold text-navy"
          >
            <span>{channel.label}</span>
            <input
              type="checkbox"
              checked={settings[channel.key]}
              onChange={(e) => onChange({ [channel.key]: e.target.checked })}
              className="h-4 w-4 accent-coral"
            />
          </label>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label
            htmlFor="call-max-duration"
            className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
          >
            Max Call Duration (sec)
          </label>
          <input
            id="call-max-duration"
            type="number"
            min={30}
            max={1800}
            value={settings.maxCallDurationSec}
            onChange={(e) =>
              onChange({ maxCallDurationSec: Number.parseInt(e.target.value, 10) || 60 })
            }
            className="mt-1.5 min-h-[38px] w-full rounded-xl border border-navy/15 bg-frost px-3 text-xs font-semibold text-navy"
          />
        </div>

        <div>
          <label
            htmlFor="call-silence-timeout"
            className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
          >
            Silence Timeout (sec)
          </label>
          <input
            id="call-silence-timeout"
            type="number"
            min={3}
            max={120}
            value={settings.silenceTimeoutSec}
            onChange={(e) =>
              onChange({ silenceTimeoutSec: Number.parseInt(e.target.value, 10) || 10 })
            }
            className="mt-1.5 min-h-[38px] w-full rounded-xl border border-navy/15 bg-frost px-3 text-xs font-semibold text-navy"
          />
        </div>

        <div>
          <label
            htmlFor="call-retry-attempts"
            className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
          >
            Outbound Retry Attempts
          </label>
          <input
            id="call-retry-attempts"
            type="number"
            min={0}
            max={5}
            value={settings.retryAttempts}
            onChange={(e) => onChange({ retryAttempts: Number.parseInt(e.target.value, 10) || 0 })}
            className="mt-1.5 min-h-[38px] w-full rounded-xl border border-navy/15 bg-frost px-3 text-xs font-semibold text-navy"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="call-hours"
            className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
          >
            Operating Hours
          </label>
          <select
            id="call-hours"
            value={settings.operatingHours}
            onChange={(e) => onChange({ operatingHours: e.target.value })}
            className="mt-1.5 min-h-[38px] w-full rounded-xl border border-navy/15 bg-frost px-3 text-xs font-semibold text-navy"
          >
            <option value="24/7 Continuous Operations">24/7 Continuous Operations</option>
            <option value="06:00 – 22:00 Regional Dispatch">06:00 – 22:00 Regional Dispatch</option>
            <option value="Night Linehaul Watch (20:00 – 06:00)">
              Night Linehaul Watch (20:00 – 06:00)
            </option>
          </select>
        </div>

        <div>
          <label
            htmlFor="call-timezone"
            className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
          >
            Time Zone
          </label>
          <input
            id="call-timezone"
            type="text"
            value={settings.timeZone}
            onChange={(e) => onChange({ timeZone: e.target.value })}
            className="mt-1.5 min-h-[38px] w-full rounded-xl border border-navy/15 bg-frost px-3 text-xs font-semibold text-navy"
          />
        </div>
      </div>

      <div className="space-y-3 rounded-2xl border border-navy/15 bg-frost/70 p-4">
        <label className="flex cursor-pointer items-center justify-between gap-3">
          <span>
            <span className="block text-xs font-bold text-navy">
              Call Recording Preference (Simulated)
            </span>
            <span className="block text-[11px] text-navy-muted">
              Play automated consent notice before logging transcript in workspace archive.
            </span>
          </span>
          <input
            type="checkbox"
            checked={settings.recordCalls}
            onChange={(e) => onChange({ recordCalls: e.target.checked })}
            className="h-4 w-4 accent-coral"
          />
        </label>

        <div>
          <label
            htmlFor="call-consent-msg"
            className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
          >
            Recording Consent Message
          </label>
          <input
            id="call-consent-msg"
            type="text"
            value={settings.recordingConsentMessage}
            onChange={(e) => onChange({ recordingConsentMessage: e.target.value })}
            className="mt-1.5 min-h-[38px] w-full rounded-xl border border-navy/15 bg-surface px-3 text-xs text-navy"
          />
        </div>

        <div>
          <label
            htmlFor="call-transfer-pref"
            className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
          >
            Human Transfer Preference
          </label>
          <input
            id="call-transfer-pref"
            type="text"
            value={settings.humanTransferPreference}
            onChange={(e) => onChange({ humanTransferPreference: e.target.value })}
            className="mt-1.5 min-h-[38px] w-full rounded-xl border border-navy/15 bg-surface px-3 text-xs text-navy"
          />
        </div>
      </div>
    </div>
  );
}
