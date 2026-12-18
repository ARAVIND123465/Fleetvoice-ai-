import { useState, type FormEvent } from 'react';
import { Lock, ShieldCheck } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { DEMO_PLATFORM_OPERATORS } from '@/services/platformAuth.service';
import { useSuperAdminStore } from '@/stores/superAdmin.store';
import type { PlatformRole } from '@/types/superAdmin.types';

export default function SuperAdminLoginPage(): JSX.Element {
  useDocumentTitle('Platform Super Admin Sign In (Simulated)');
  const navigate = useNavigate();
  const location = useLocation();
  const signInPlatformAdmin = useSuperAdminStore((s) => s.signInPlatformAdmin);

  const [selectedRole, setSelectedRole] = useState<PlatformRole>('Platform Super Admin');
  const [email, setEmail] = useState('meera.krishnan@platform.fleetvoice-demo.example');

  const from =
    typeof location.state === 'object' &&
    location.state !== null &&
    'from' in location.state &&
    typeof (location.state as { from: unknown }).from === 'string'
      ? (location.state as { from: string }).from
      : '/superadmin/dashboard';

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    signInPlatformAdmin(selectedRole, email);
    navigate(from, { replace: true });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-navy p-4 text-frost">
      <main className="w-full max-w-lg rounded-card border border-frost/15 bg-surface p-8 text-navy shadow-2xl">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-coral-soft px-3 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-coral-ink">
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          Internal Platform Control Portal · Simulated
        </span>

        <h1 className="mt-4 font-display text-3xl font-semibold text-navy">
          FleetVoice SaaS Operator Sign In
        </h1>
        <p className="mt-2 text-xs text-navy-muted">
          Isolated internal portal for managing simulated tenants, plans, system health, and feature
          flags. Signing into a customer workspace (<code>/app</code>) never grants access here.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4 text-xs">
          <label className="block space-y-1 font-semibold text-navy">
            <span>Operator Email (Simulated)</span>
            <input
              type="email"
              required
              aria-label="Platform operator email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2.5 text-navy"
            />
          </label>

          <label className="block space-y-1 font-semibold text-navy">
            <span>Simulated Platform Role</span>
            <select
              aria-label="Select simulated platform role"
              value={selectedRole}
              onChange={(e) => {
                const role = e.target.value as PlatformRole;
                setSelectedRole(role);
                const match = DEMO_PLATFORM_OPERATORS.find((op) => op.role === role);
                if (match) setEmail(match.email);
              }}
              className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2.5 text-navy"
            >
              {DEMO_PLATFORM_OPERATORS.map((op) => (
                <option key={op.role} value={op.role}>
                  {op.role}
                </option>
              ))}
              <option value="Trust & Safety Reviewer">Trust & Safety Reviewer</option>
            </select>
          </label>

          <button
            type="submit"
            className="btn-primary inline-flex w-full items-center justify-center gap-2"
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Enter Simulated Platform Portal
          </button>
        </form>

        <div className="mt-6 flex items-center justify-between border-t border-navy/10 pt-4 text-[11px] text-navy-muted">
          <span>Demo mode — no production credentials</span>
          <Link to="/" className="font-semibold text-coral-ink hover:underline">
            Return to Public Site
          </Link>
        </div>
      </main>
    </div>
  );
}
