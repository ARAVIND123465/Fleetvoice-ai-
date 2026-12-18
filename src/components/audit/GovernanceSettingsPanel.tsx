import type { AuditGovernanceSettings } from '@/types/audit.types';

export function GovernanceSettingsPanel({
  settings,
  canManage,
  onUpdate,
}: {
  settings: AuditGovernanceSettings;
  canManage: boolean;
  onUpdate: (patch: Partial<AuditGovernanceSettings>) => void;
}): JSX.Element {
  return (
    <div className="space-y-4 text-xs">
      <div className="rounded-2xl border border-coral-deep/30 bg-coral-soft/20 p-4 text-navy">
        <strong>Governance Scope Disclosure:</strong> Settings configure frontend simulation
        preferences only. FleetVoice AI does NOT claim SOC 2, ISO 27001, GDPR, or HIPAA
        certifications and performs zero automatic record deletion from browser state.
      </div>

      <section className="fv-card space-y-4 p-6">
        <strong className="block font-display text-base font-semibold text-navy">
          Audit Retention, Redaction &amp; Review Preferences
        </strong>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="space-y-1 font-semibold text-navy">
            <span>Audit Trail Retention Window (Days)</span>
            <select
              aria-label="Audit trail retention days"
              disabled={!canManage}
              value={settings.auditRetentionDays}
              onChange={(e) => onUpdate({ auditRetentionDays: Number(e.target.value) })}
              className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
            >
              {[180, 365, 730, 1095].map((d) => (
                <option key={d} value={d}>
                  {d} Days (Preference Preview)
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1 font-semibold text-navy">
            <span>Conversation Transcript Retention (Days)</span>
            <select
              aria-label="Conversation retention days"
              disabled={!canManage}
              value={settings.conversationRetentionDays}
              onChange={(e) => onUpdate({ conversationRetentionDays: Number(e.target.value) })}
              className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
            >
              {[30, 90, 180, 365].map((d) => (
                <option key={d} value={d}>
                  {d} Days (Preference Preview)
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid grid-cols-1 gap-2.5 pt-2 sm:grid-cols-2">
          {(
            [
              ['redactSensitiveFields', 'Enable sensitive token & credential redaction'],
              [
                'restrictExportsToAuthorizedRoles',
                'Restrict CSV audit exports by audit.export RBAC',
              ],
              ['requireApprovalForBulkExports', 'Require approval policy gate on bulk exports'],
              ['restrictRecordingAccess', 'Restrict call waveform access by role'],
              ['enableAdminSecurityReview', 'Flag failed logins & permission denials for review'],
              ['enableIncidentReviewPolicy', 'Require verified checklist before incident closure'],
            ] as const
          ).map(([key, label]) => (
            <label
              key={key}
              className="flex items-center gap-2 rounded-xl border border-navy/10 bg-frost/60 p-3 font-semibold text-navy"
            >
              <input
                type="checkbox"
                disabled={!canManage}
                checked={settings[key]}
                onChange={(e) => onUpdate({ [key]: e.target.checked })}
                className="accent-coral"
              />
              {label}
            </label>
          ))}
        </div>
      </section>
    </div>
  );
}
