import type { DataRetentionPolicy } from '@/types/settings.types';

export function DataGovernancePanel({
  policies,
  canManage,
  onUpdatePolicy,
}: {
  policies: ReadonlyArray<DataRetentionPolicy>;
  canManage: boolean;
  onUpdatePolicy: (policyId: string, patch: Partial<DataRetentionPolicy>) => void;
}): JSX.Element {
  return (
    <div className="space-y-4 text-xs">
      <div className="rounded-2xl border border-coral-deep/30 bg-coral-soft/20 p-4 text-navy">
        <strong>Governance &amp; Retention Scope Notice:</strong> Policies below capture retention
        preferences only. FleetVoice AI does NOT automatically purge operational records or claim
        GDPR / SOC 2 / ISO 27001 certification prior to backend compliance infrastructure.
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {policies.map((pol) => (
          <article key={pol.id} className="fv-card space-y-3 p-5">
            <div className="flex items-start justify-between gap-2 border-b border-navy/10 pb-2.5">
              <div>
                <strong className="font-display text-base font-semibold text-navy">
                  {pol.label}
                </strong>
                <p className="mt-0.5 text-[11px] text-navy-muted">{pol.backendEnforcementNote}</p>
              </div>
              <span className="rounded-lg bg-powder-soft px-2 py-1 font-mono font-semibold text-navy">
                {pol.retentionDaysPreview}d pref
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <label className="space-y-1 font-semibold text-navy">
                <span>Retention Window Preference (Days)</span>
                <select
                  aria-label={`Retention days for ${pol.label}`}
                  disabled={!canManage}
                  value={pol.retentionDaysPreview}
                  onChange={(e) =>
                    onUpdatePolicy(pol.id, { retentionDaysPreview: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-1.5 text-navy"
                >
                  {[30, 90, 180, 365, 730].map((d) => (
                    <option key={d} value={d}>
                      {d} Days (Preference)
                    </option>
                  ))}
                </select>
              </label>

              <div className="space-y-1.5 pt-1">
                <label className="flex items-center gap-2 font-semibold text-navy">
                  <input
                    type="checkbox"
                    disabled={!canManage}
                    checked={pol.sensitiveFieldRedactionEnabled}
                    onChange={(e) =>
                      onUpdatePolicy(pol.id, {
                        sensitiveFieldRedactionEnabled: e.target.checked,
                      })
                    }
                    className="accent-coral"
                  />
                  Sensitive field redaction
                </label>

                <label className="flex items-center gap-2 font-semibold text-navy">
                  <input
                    type="checkbox"
                    disabled={!canManage}
                    checked={pol.restrictExportsToAuthorizedRoles}
                    onChange={(e) =>
                      onUpdatePolicy(pol.id, {
                        restrictExportsToAuthorizedRoles: e.target.checked,
                      })
                    }
                    className="accent-coral"
                  />
                  Restrict CSV/Log exports by RBAC
                </label>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
