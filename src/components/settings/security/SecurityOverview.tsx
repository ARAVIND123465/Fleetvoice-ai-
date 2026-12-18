import { useState } from 'react';
import { LockKeyhole, Shield } from 'lucide-react';
import { evaluatePasswordPolicyPreview } from '@/services/mockSecurity.service';
import type { PasswordPolicyConfig, SecurityPolicy } from '@/types/settings.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function SecurityOverview({
  policies,
  passwordPolicy,
  canManage,
  onUpdatePasswordPolicy,
}: {
  policies: ReadonlyArray<SecurityPolicy>;
  passwordPolicy: PasswordPolicyConfig;
  canManage: boolean;
  onUpdatePasswordPolicy: (patch: Partial<PasswordPolicyConfig>) => void;
}): JSX.Element {
  const [sampleInput, setSampleInput] = useState('');
  const evaluation = evaluatePasswordPolicyPreview(sampleInput, passwordPolicy);

  return (
    <div className="space-y-6 text-xs">
      <div className="rounded-2xl border border-coral-deep/30 bg-coral-soft/20 p-4 text-navy">
        <strong>Security Boundary Notice:</strong> Security controls below preview desired policies.
        FleetVoice AI frontend does NOT store passwords, secrets, or tokens, and claims no
        compliance certification until backend Phase 9 IAM launches.
      </div>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {policies.map((pol) => (
          <article key={pol.id} className="fv-card flex flex-col justify-between gap-3 p-5">
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <strong className="inline-flex items-center gap-1.5 font-display text-sm font-semibold text-navy">
                  <Shield className="h-4 w-4 text-coral-deep" aria-hidden="true" />
                  {pol.title}
                </strong>
                <StatusBadge
                  tone={
                    pol.status === 'Configured in demo'
                      ? 'success'
                      : pol.status === 'Requires review' || pol.status === 'Not configured'
                        ? 'coral'
                        : 'powder'
                  }
                >
                  {pol.status}
                </StatusBadge>
              </div>
              <p className="text-navy-muted">{pol.description}</p>
              <div className="rounded-xl border border-navy/10 bg-frost/70 p-2.5 text-[11px] text-navy">
                {pol.preferenceSummary}
              </div>
            </div>
            <span className="text-[10px] text-navy-muted">{pol.backendRequirementNote}</span>
          </article>
        ))}
      </section>

      <section className="fv-card space-y-4 p-5">
        <div className="flex items-center gap-2 border-b border-navy/10 pb-2.5">
          <LockKeyhole className="h-4 w-4 text-coral-deep" aria-hidden="true" />
          <strong className="font-display text-base font-semibold text-navy">
            Password Policy Preferences (No Passwords Persisted)
          </strong>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <label className="space-y-1 font-semibold text-navy">
            <span>Minimum Password Length Preference</span>
            <input
              type="number"
              min={8}
              max={64}
              disabled={!canManage}
              value={passwordPolicy.minLength}
              onChange={(e) => onUpdatePasswordPolicy({ minLength: Number(e.target.value) || 12 })}
              className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
            />
          </label>

          <label className="flex items-center gap-2 pt-5 font-semibold text-navy">
            <input
              type="checkbox"
              disabled={!canManage}
              checked={passwordPolicy.blockCommonPasswords}
              onChange={(e) => onUpdatePasswordPolicy({ blockCommonPasswords: e.target.checked })}
              className="accent-coral"
            />
            Block common passwords
          </label>

          <label className="flex items-center gap-2 pt-5 font-semibold text-navy">
            <input
              type="checkbox"
              disabled={!canManage}
              checked={passwordPolicy.compromisedPasswordScreeningPref}
              onChange={(e) =>
                onUpdatePasswordPolicy({ compromisedPasswordScreeningPref: e.target.checked })
              }
              className="accent-coral"
            />
            Enable breached password check preference
          </label>
        </div>

        <p className="text-[11px] text-navy-muted">
          Arbitrary periodic rotation is disabled by default (
          {String(passwordPolicy.periodicExpiryDisabledByDefault)}). Try a sample string purely in
          browser memory:
        </p>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <input
            type="text"
            aria-label="In-memory password rule tester"
            placeholder="Type temporary sample phrase (never stored)..."
            value={sampleInput}
            onChange={(e) => setSampleInput(e.target.value)}
            className="rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
          />
          <div className="flex flex-wrap items-center gap-2">
            {evaluation.checks.map((chk) => (
              <span
                key={chk.label}
                className={`rounded-lg px-2 py-1 text-[11px] font-semibold ${
                  chk.ok ? 'bg-success-soft text-success' : 'bg-coral-soft text-coral-ink'
                }`}
              >
                {chk.ok ? 'Pass:' : 'Needs:'} {chk.label}
              </span>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
