import { Smartphone } from 'lucide-react';
import type { MFAConfigPreview, MFAMethodKind } from '@/types/settings.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

const METHODS: ReadonlyArray<MFAMethodKind> = [
  'Authenticator application',
  'Passkeys',
  'Recovery codes',
  'Organization SSO',
];

export function MFAPreview({
  mfa,
  canManage,
  onToggleMethod,
  onChangeEnforcement,
}: {
  mfa: MFAConfigPreview;
  canManage: boolean;
  onToggleMethod: (method: MFAMethodKind) => void;
  onChangeEnforcement: (enf: MFAConfigPreview['organizationEnforcement']) => void;
}): JSX.Element {
  return (
    <section className="fv-card space-y-4 p-5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy/10 pb-3">
        <div className="flex items-center gap-2">
          <Smartphone className="h-4 w-4 text-coral-deep" aria-hidden="true" />
          <strong className="font-display text-base font-semibold text-navy">
            Multi-Factor Authentication Preview (Simulated Enrollment Only)
          </strong>
        </div>
        <StatusBadge tone="powder">{mfa.verificationStatusLabel}</StatusBadge>
      </div>

      <label className="block max-w-sm space-y-1 font-semibold text-navy">
        <span>Organization Enforcement Preference</span>
        <select
          aria-label="MFA enforcement preference"
          disabled={!canManage}
          value={mfa.organizationEnforcement}
          onChange={(e) =>
            onChangeEnforcement(e.target.value as MFAConfigPreview['organizationEnforcement'])
          }
          className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
        >
          <option value="Required for admins (Preview)">Required for admins (Preview)</option>
          <option value="Optional preview">Optional preview</option>
          <option value="All members (Preview)">All members (Preview)</option>
        </select>
      </label>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {METHODS.map((method) => {
          const enrolled = mfa.enrolledMethods.includes(method);
          return (
            <button
              key={method}
              type="button"
              disabled={!canManage}
              onClick={() => onToggleMethod(method)}
              className={`rounded-xl border p-3 text-left transition-colors ${
                enrolled
                  ? 'border-powder-deep/50 bg-powder-soft/35 text-navy'
                  : 'border-navy/10 bg-frost/50 text-navy-muted hover:bg-frost'
              }`}
            >
              <strong className="block">{method}</strong>
              <span className="mt-0.5 block text-[11px]">
                {enrolled ? 'Simulated Enrolled (Toggle Off)' : 'Simulate Enrollment Preview'}
              </span>
            </button>
          );
        })}
      </div>

      <p className="text-[11px] text-navy-muted">
        Recovery preference: {mfa.recoveryPreference}. Zero cryptographic authenticator secrets, QR
        URIs, or real recovery codes are generated in frontend preview mode.
      </p>
    </section>
  );
}
