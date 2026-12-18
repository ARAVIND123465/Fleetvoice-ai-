import { ArrowLeft, Unlock } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { hasPlatformPermission } from '@/services/platformAuth.service';
import { useSuperAdminStore } from '@/stores/superAdmin.store';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { PlatformGuard } from '@/components/superadmin/PlatformGuard';

export default function PlatformUserDetailPage(): JSX.Element {
  const { userId } = useParams();
  const users = useSuperAdminStore((s) => s.users);
  const role = useSuperAdminStore((s) => s.platformSession.role);
  const updatePlatformUserStatus = useSuperAdminStore((s) => s.updatePlatformUserStatus);

  const user = users.find((u) => u.id === userId) ?? null;
  const canManage = hasPlatformPermission(role, 'platform.users.manage');

  return (
    <PlatformGuard permission="platform.users.view" areaName="Platform User Profile">
      <div className="space-y-6 text-xs">
        <PageHeader
          eyebrow="Identity Summary"
          title={user ? user.name : 'User Not Found'}
          description="Simulated account status, lockout indicator, and security preview."
          badgeLabel="Simulated Identity"
          badgeTone="powder"
          actions={
            <Link
              to="/superadmin/users"
              className="inline-flex items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3.5 py-2 font-semibold text-navy hover:bg-powder-soft"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              All Users
            </Link>
          }
        />

        {user ? (
          <section className="fv-card space-y-4 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-navy/10 pb-3">
              <div>
                <span className="font-mono font-bold text-coral-deep">{user.id}</span>
                <p className="mt-0.5 text-navy">{user.email}</p>
                <p className="text-navy-muted">
                  {user.organizationName} · Role: {user.roleLabel}
                </p>
              </div>
              <StatusBadge tone={user.accountStatus === 'Active' ? 'success' : 'coral'}>
                {user.accountStatus}
              </StatusBadge>
            </div>

            {user.lockoutReason ? (
              <div className="rounded-xl bg-coral-soft/25 p-3 text-navy">
                <strong>Lockout Reason:</strong> {user.lockoutReason}
              </div>
            ) : null}

            <p className="text-navy-muted">
              Last simulated activity:{' '}
              <strong className="text-navy">{user.lastSimulatedLoginLabel}</strong> · MFA Preview:{' '}
              <strong className="text-navy">
                {user.mfaPreviewEnabled ? 'Enabled' : 'Not enabled'}
              </strong>
            </p>

            {canManage && user.accountStatus !== 'Active' ? (
              <button
                type="button"
                onClick={() =>
                  updatePlatformUserStatus(user.id, 'Active', 'Unlocked from Platform User Detail')
                }
                className="btn-primary inline-flex items-center gap-1.5 text-xs"
              >
                <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                Unlock Account (Simulated)
              </button>
            ) : null}
          </section>
        ) : (
          <div className="fv-card p-6 text-navy">
            User <code>{userId}</code> not found.
          </div>
        )}
      </div>
    </PlatformGuard>
  );
}
