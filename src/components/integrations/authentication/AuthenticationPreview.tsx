import { KeyRound, Lock, ShieldCheck } from 'lucide-react';
import type { AuthenticationMethod } from '@/types/integration.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface AuthenticationPreviewProps {
  method: AuthenticationMethod;
  placeholderMask?: string;
  rotationIntervalDays?: number;
  authorizationStatus?: string;
  scopes?: ReadonlyArray<string>;
}

const AUTH_FIELDS_MAP: Readonly<Record<AuthenticationMethod, string[]>> = {
  'API Key': ['Header / Query Parameter Name', 'Fictional API Key Placeholder'],
  'Bearer Token': ['Authorization Header (Bearer)', 'Managed Token Reference'],
  'OAuth 2.0': ['Authorization Code Grant (Planned)', 'Client Reference & Scopes'],
  'Basic Authentication': ['Service Account Alias (Non-secret)', 'Backend Encrypted Secret Ref'],
  'Custom Header': ['Custom Header Name', 'Fictional Header Value Ref'],
  None: ['No Authentication Headers Configured'],
};

export function AuthenticationPreview({
  method,
  placeholderMask = '[MANAGED_BY_BACKEND_VAULT]',
  rotationIntervalDays = 90,
  authorizationStatus = 'Planned Backend Setup',
  scopes = ['read:operations'],
}: AuthenticationPreviewProps): JSX.Element {
  const fields = AUTH_FIELDS_MAP[method] ?? AUTH_FIELDS_MAP['None'];

  return (
    <section className="fv-card space-y-3 p-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy/10 pb-2.5">
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-coral-deep" aria-hidden="true" />
          <strong className="font-display text-base font-semibold text-navy">
            Authentication Configuration Preview ({method})
          </strong>
        </div>
        <StatusBadge tone="navy">{authorizationStatus}</StatusBadge>
      </div>

      <div
        role="note"
        className="flex items-start gap-2 rounded-xl border border-navy/15 bg-powder-soft/45 p-3 text-navy"
      >
        <Lock className="mt-0.5 h-4 w-4 shrink-0 text-navy" aria-hidden="true" />
        <span>
          Production credentials, OAuth tokens, and HMAC secrets will be encrypted and stored
          exclusively by the backend vault. No real API keys or passwords are requested or saved in
          browser memory or storage.
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {fields.map((label, idx) => (
          <label key={label} className="space-y-1 font-semibold text-navy">
            <span>{label}</span>
            <input
              type="text"
              disabled
              readOnly
              aria-label={label}
              value={idx === 0 ? `${method} Reference` : placeholderMask}
              className="w-full cursor-not-allowed rounded-xl border border-navy/15 bg-frost px-3 py-2 font-mono text-[11px] text-navy-muted"
            />
          </label>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-navy-muted">
        <span className="inline-flex items-center gap-1">
          <ShieldCheck className="h-3.5 w-3.5 text-success" aria-hidden="true" />
          Credential Rotation Policy: Every {rotationIntervalDays} days
        </span>
        <span>Scopes: {scopes.join(', ')}</span>
      </div>
    </section>
  );
}
