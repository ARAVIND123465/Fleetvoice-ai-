import { hasPlatformPermission } from '@/services/platformAuth.service';
import { useSuperAdminStore } from '@/stores/superAdmin.store';

export function PlatformSettingsPanel(): JSX.Element {
  const settings = useSuperAdminStore((s) => s.platformSettings);
  const role = useSuperAdminStore((s) => s.platformSession.role);
  const updatePlatformSettings = useSuperAdminStore((s) => s.updatePlatformSettings);

  const canManage = hasPlatformPermission(role, 'platform.settings.manage');

  return (
    <div className="space-y-4 text-xs">
      <div className="rounded-2xl border border-coral-deep/30 bg-coral-soft/20 p-4 text-navy">
        <strong>Platform Settings Guardrail:</strong> All toggles apply to the local frontend
        operator simulation only and record an internal Platform Audit entry.
      </div>

      <section className="fv-card space-y-4 p-6">
        <strong className="block font-display text-base font-semibold text-navy">
          Global Operator Safeguards &amp; Telemetry Preferences
        </strong>

        <div className="space-y-3">
          {(
            [
              [
                'simulationModeBannerVisible',
                'Display simulated SaaS operator banner in platform header',
              ],
              [
                'requireSuspensionReason',
                'Require documented audit reason (>= 8 chars) before tenant suspension',
              ],
              [
                'requireFeatureFlagAuditNote',
                'Record platform audit entries on every feature flag adjustment',
              ],
              [
                'enforceMfaForPlatformAdminsPreview',
                'Enforce simulated MFA policy preview on platform operator accounts',
              ],
            ] as const
          ).map(([key, label]) => (
            <label
              key={key}
              className="flex items-center justify-between gap-3 rounded-xl border border-navy/10 bg-frost/60 p-3 font-semibold text-navy"
            >
              <span>{label}</span>
              <input
                type="checkbox"
                disabled={!canManage}
                checked={settings[key]}
                onChange={(e) => updatePlatformSettings({ [key]: e.target.checked })}
              />
            </label>
          ))}
        </div>

        <label className="block space-y-1 font-semibold text-navy">
          <span>Platform Banner Notice</span>
          <input
            type="text"
            disabled={!canManage}
            value={settings.maintenanceWindowBanner}
            onChange={(e) => updatePlatformSettings({ maintenanceWindowBanner: e.target.value })}
            className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
          />
        </label>
      </section>
    </div>
  );
}
