import { useState } from 'react';
import { BellRing } from 'lucide-react';
import type { NotificationChannelKey, NotificationPreference } from '@/types/settings.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function NotificationPreferenceForm({
  preferences,
  canEdit,
  onToggleChannel,
}: {
  preferences: ReadonlyArray<NotificationPreference>;
  canEdit: boolean;
  onToggleChannel: (
    prefId: string,
    channel: NotificationChannelKey,
    nextVal: boolean,
  ) => { ok: boolean; error?: string };
}): JSX.Element {
  const [guardError, setGuardError] = useState<string | null>(null);

  const handleToggle = (prefId: string, channel: NotificationChannelKey, nextVal: boolean) => {
    setGuardError(null);
    const res = onToggleChannel(prefId, channel, nextVal);
    if (!res.ok) {
      setGuardError(res.error ?? 'Mandatory operational notification cannot be disabled.');
    }
  };

  return (
    <div className="space-y-4 text-xs">
      {guardError ? (
        <div
          role="alert"
          className="rounded-2xl border border-coral-deep/35 bg-coral-soft/25 p-3 font-semibold text-coral-ink"
        >
          {guardError}
        </div>
      ) : null}

      <div className="fv-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-navy/10 bg-frost/60 px-5 py-3">
          <strong className="inline-flex items-center gap-2 font-display text-base font-semibold text-navy">
            <BellRing className="h-4 w-4 text-coral-deep" aria-hidden="true" />
            Channel Notification Matrix (Simulation · Zero External Emails/SMS)
          </strong>
          <StatusBadge tone="powder">Mandatory Critical Rules Enforced</StatusBadge>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="border-b border-navy/10 bg-frost/75 text-[11px] uppercase tracking-wider text-navy-muted">
                <th className="px-4 py-3 font-semibold">Operational Topic</th>
                <th className="px-4 py-3 text-center font-semibold">In-App</th>
                <th className="px-4 py-3 text-center font-semibold">Email (Sim)</th>
                <th className="px-4 py-3 text-center font-semibold">SMS (Sim)</th>
                <th className="px-4 py-3 text-center font-semibold">WhatsApp (Sim)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10">
              {preferences.map((pref) => (
                <tr key={pref.id} className="hover:bg-frost/50">
                  <td className="px-4 py-3">
                    <strong className="text-navy">{pref.topic}</strong>
                    {pref.isMandatoryCritical ? (
                      <span className="ml-2 rounded bg-coral-soft px-1.5 py-0.5 text-[10px] font-bold text-coral-ink">
                        Mandatory Critical
                      </span>
                    ) : null}
                  </td>
                  {(['inApp', 'email', 'sms', 'whatsapp'] as const).map((channel) => (
                    <td key={channel} className="px-4 py-3 text-center">
                      <input
                        type="checkbox"
                        aria-label={`${pref.topic} ${channel}`}
                        disabled={!canEdit}
                        checked={pref[channel]}
                        onChange={(e) => handleToggle(pref.id, channel, e.target.checked)}
                        className="accent-coral"
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
