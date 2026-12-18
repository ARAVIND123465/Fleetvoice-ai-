import { ShieldCheck } from 'lucide-react';
import { useSuperAdminStore } from '@/stores/superAdmin.store';
import { PageHeader } from '@/components/shared/PageHeader';
import { PlatformGuard } from '@/components/superadmin/PlatformGuard';

export default function PlatformSecurityPage(): JSX.Element {
  const settings = useSuperAdminStore((s) => s.platformSettings);
  const users = useSuperAdminStore((s) => s.users);
  const lockedCount = users.filter((u) => u.accountStatus === 'Locked').length;

  return (
    <PlatformGuard permission="platform.security.view" areaName="Platform Security Controls">
      <div className="space-y-6 text-xs">
        <PageHeader
          eyebrow="Platform Trust & Security"
          title="Platform Security Posture (Simulated)"
          description="Overview of operator access controls, least-privilege role enforcement, simulated lockout counters, and customer data isolation boundaries."
          badgeLabel="Simulated · Non-Production"
          badgeTone="coral"
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="fv-card p-5">
            <span className="text-[10px] font-bold uppercase text-navy-muted">
              Admin MFA Preview
            </span>
            <strong className="mt-1 flex items-center gap-1.5 font-display text-xl text-navy">
              <ShieldCheck className="h-5 w-5 text-coral-deep" aria-hidden="true" />
              {settings.enforceMfaForPlatformAdminsPreview ? 'Required (Sim)' : 'Optional'}
            </strong>
          </div>
          <div className="fv-card p-5">
            <span className="text-[10px] font-bold uppercase text-navy-muted">
              Locked Demo Accounts
            </span>
            <strong className="mt-1 block font-display text-xl text-navy">{lockedCount}</strong>
          </div>
          <div className="fv-card p-5">
            <span className="text-[10px] font-bold uppercase text-navy-muted">
              Support Impersonation
            </span>
            <strong className="mt-1 block font-display text-xl text-navy">
              Disabled by Design
            </strong>
          </div>
        </div>
      </div>
    </PlatformGuard>
  );
}
