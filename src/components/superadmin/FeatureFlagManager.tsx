import { Flag } from 'lucide-react';
import { hasPlatformPermission } from '@/services/platformAuth.service';
import { useSuperAdminStore } from '@/stores/superAdmin.store';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function FeatureFlagManager(): JSX.Element {
  const featureFlags = useSuperAdminStore((s) => s.featureFlags);
  const role = useSuperAdminStore((s) => s.platformSession.role);
  const toggleFeatureFlag = useSuperAdminStore((s) => s.toggleFeatureFlag);
  const updateFeatureFlagRollout = useSuperAdminStore((s) => s.updateFeatureFlagRollout);

  const canManage = hasPlatformPermission(role, 'platform.feature_flags.manage');

  return (
    <div className="space-y-4 text-xs">
      <div className="rounded-2xl border border-powder-deep/35 bg-powder-soft/30 p-4 text-navy">
        <strong>Feature Flags vs. Commercial Entitlements:</strong> Feature flags control technical
        rollout cohorts (beta/gradual rollout). Commercial plan quotas remain governed exclusively
        by published Plan Versions. Every toggle writes a Platform Audit event.
      </div>

      <div className="space-y-3">
        {featureFlags.map((flag) => (
          <article key={flag.key} className="fv-card space-y-3 p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Flag className="h-4 w-4 text-coral-deep" aria-hidden="true" />
                  <strong className="font-display text-base font-semibold text-navy">
                    {flag.name}
                  </strong>
                </div>
                <code className="mt-0.5 inline-block text-[11px] text-coral-ink">{flag.key}</code>
                <p className="mt-1 text-navy-muted">{flag.description}</p>
              </div>

              <div className="flex items-center gap-2">
                <StatusBadge tone={flag.enabledGlobally ? 'success' : 'powder'}>
                  {flag.enabledGlobally
                    ? 'Enabled Globally'
                    : `${flag.rolloutPercentage}% Targeted`}
                </StatusBadge>
                {canManage ? (
                  <button
                    type="button"
                    onClick={() => toggleFeatureFlag(flag.key, !flag.enabledGlobally)}
                    className={
                      flag.enabledGlobally
                        ? 'rounded-xl border border-navy/15 bg-surface px-3 py-1.5 font-semibold text-navy'
                        : 'btn-primary text-xs'
                    }
                  >
                    {flag.enabledGlobally ? 'Disable Global' : 'Enable Global'}
                  </button>
                ) : null}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-navy/10 bg-frost/60 p-3">
              <span className="text-navy-muted">
                Category: <strong className="text-navy">{flag.category}</strong> · {flag.note}
              </span>
              {canManage ? (
                <label className="inline-flex items-center gap-2 font-semibold text-navy">
                  <span>Rollout %:</span>
                  <input
                    type="range"
                    aria-label={`Rollout percentage for ${flag.key}`}
                    min={0}
                    max={100}
                    step={5}
                    value={flag.rolloutPercentage}
                    onChange={(e) => updateFeatureFlagRollout(flag.key, Number(e.target.value))}
                  />
                  <span className="font-mono">{flag.rolloutPercentage}%</span>
                </label>
              ) : null}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
