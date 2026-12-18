import { useState } from 'react';
import { KeyRound } from 'lucide-react';
import type { RoleDefinition } from '@/types/permission.types';
import type { SSOConfiguration } from '@/types/settings.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function SSOPreview({
  ssoConfigs,
  roles,
  canManage,
  onUpdateSSO,
}: {
  ssoConfigs: ReadonlyArray<SSOConfiguration>;
  roles: ReadonlyArray<RoleDefinition>;
  canManage: boolean;
  onUpdateSSO: (ssoId: string, patch: Partial<SSOConfiguration>) => { ok: boolean; error?: string };
}): JSX.Element {
  const [domainDrafts, setDomainDrafts] = useState<Record<string, string>>(() =>
    Object.fromEntries(ssoConfigs.map((c) => [c.id, c.organizationDomainPlaceholder])),
  );
  const [feedback, setFeedback] = useState<string | null>(null);

  return (
    <section className="fv-card space-y-4 p-5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy/10 pb-3">
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-coral-deep" aria-hidden="true" />
          <strong className="font-display text-base font-semibold text-navy">
            Enterprise SSO Blueprints (Planned Backend OIDC / SAML)
          </strong>
        </div>
        <StatusBadge tone="powder">Zero Client Secrets Collected</StatusBadge>
      </div>

      {feedback ? (
        <div
          role="status"
          className="rounded-xl border border-coral-deep/35 bg-coral-soft/20 px-3 py-2 font-semibold text-navy"
        >
          {feedback}
        </div>
      ) : null}

      <div className="space-y-3">
        {ssoConfigs.map((cfg) => (
          <div key={cfg.id} className="rounded-xl border border-navy/10 bg-frost/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <strong className="text-navy">{cfg.provider}</strong> ·{' '}
                <span className="font-mono text-[11px] text-navy-muted">{cfg.protocol}</span>
              </div>
              <StatusBadge
                tone={cfg.status === 'Draft Configured (Simulated)' ? 'success' : 'powder'}
              >
                {cfg.status}
              </StatusBadge>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="space-y-1 font-semibold text-navy">
                <span>Organization Domain Placeholder</span>
                <input
                  type="text"
                  disabled={!canManage}
                  value={domainDrafts[cfg.id] ?? cfg.organizationDomainPlaceholder}
                  onChange={(e) =>
                    setDomainDrafts((prev) => ({ ...prev, [cfg.id]: e.target.value }))
                  }
                  className="w-full rounded-xl border border-navy/15 bg-surface px-3 py-1.5 text-navy"
                />
              </label>

              <label className="space-y-1 font-semibold text-navy">
                <span>Default Role Mapping</span>
                <select
                  disabled={!canManage}
                  value={cfg.defaultRoleId}
                  onChange={(e) => onUpdateSSO(cfg.id, { defaultRoleId: e.target.value })}
                  className="w-full rounded-xl border border-navy/15 bg-surface px-3 py-1.5 text-navy"
                >
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </label>

              <div className="flex items-end gap-2">
                <button
                  type="button"
                  disabled={!canManage}
                  onClick={() => {
                    const res = onUpdateSSO(cfg.id, {
                      organizationDomainPlaceholder: domainDrafts[cfg.id],
                      status: 'Draft Configured (Simulated)',
                    });
                    setFeedback(
                      res.ok
                        ? `Updated SSO placeholder for ${cfg.provider}.`
                        : (res.error ?? 'Blocked invalid SSO placeholder.'),
                    );
                  }}
                  className="btn-primary text-xs disabled:opacity-50"
                >
                  Save Blueprint
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
