import { LogOut, Menu, Shield } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { DEMO_PLATFORM_OPERATORS } from '@/services/platformAuth.service';
import { useSuperAdminStore } from '@/stores/superAdmin.store';
import type { PlatformRole } from '@/types/superAdmin.types';

export function SuperAdminTopbar({
  pageTitle,
  onOpenMobileMenu,
}: {
  pageTitle: string;
  onOpenMobileMenu: () => void;
}): JSX.Element {
  const navigate = useNavigate();
  const session = useSuperAdminStore((s) => s.platformSession);
  const switchPlatformRole = useSuperAdminStore((s) => s.switchPlatformRole);
  const signOutPlatformAdmin = useSuperAdminStore((s) => s.signOutPlatformAdmin);
  const showBanner = useSuperAdminStore((s) => s.platformSettings.simulationModeBannerVisible);

  return (
    <header className="sticky top-0 z-30 border-b border-navy/10 bg-surface/95 backdrop-blur">
      {showBanner ? (
        <div className="flex flex-wrap items-center justify-between gap-2 bg-navy px-4 py-1.5 text-[11px] font-semibold text-frost sm:px-6">
          <span>
            INTERNAL SAAS OPERATOR CONSOLE (SIMULATED) · Tenant conversations and PII remain
            isolated from platform support previews.
          </span>
          <span className="font-mono text-coral">NO PRODUCTION BACKEND CONNECTED</span>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open platform navigation"
            className="rounded-xl border border-navy/15 bg-frost p-2 text-navy hover:bg-powder-soft lg:hidden"
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
          </button>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-[0.11em] text-navy-muted">
              Platform Administration
            </span>
            <h2 className="font-display text-lg font-semibold text-navy">{pageTitle}</h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <label className="inline-flex items-center gap-2 rounded-xl border border-navy/15 bg-frost px-3 py-1.5">
            <Shield className="h-3.5 w-3.5 text-coral-deep" aria-hidden="true" />
            <span className="sr-only">Switch simulated platform role</span>
            <select
              aria-label="Simulated platform role switcher"
              value={session.role}
              onChange={(e) => switchPlatformRole(e.target.value as PlatformRole)}
              className="bg-transparent font-semibold text-navy focus:outline-none"
            >
              {DEMO_PLATFORM_OPERATORS.map((op) => (
                <option key={op.role} value={op.role}>
                  {op.role}
                </option>
              ))}
              <option value="Trust & Safety Reviewer">Trust & Safety Reviewer</option>
            </select>
          </label>

          <div className="hidden items-center gap-2 rounded-xl border border-navy/10 bg-frost/70 px-3 py-1.5 sm:inline-flex">
            <span className="grid h-6 w-6 place-items-center rounded-lg bg-coral-soft font-bold text-coral-ink">
              {session.initials}
            </span>
            <span className="font-semibold text-navy">{session.name}</span>
          </div>

          <button
            type="button"
            onClick={() => {
              signOutPlatformAdmin();
              navigate('/superadmin/login', { replace: true });
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 py-1.5 font-semibold text-navy hover:bg-powder-soft"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Sign Out
          </button>
        </div>
      </div>
    </header>
  );
}
