import type { ReactNode } from 'react';
import { ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { hasPlatformPermission } from '@/services/platformAuth.service';
import { useSuperAdminStore } from '@/stores/superAdmin.store';
import type { PlatformPermissionId } from '@/types/superAdmin.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function PlatformAccessDenied({ areaName }: { areaName: string }): JSX.Element {
  const role = useSuperAdminStore((s) => s.platformSession.role);

  return (
    <div
      role="alert"
      className="mx-auto max-w-[640px] rounded-card border border-coral-deep/25 bg-surface p-8 text-center shadow-sm"
    >
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-coral-soft text-coral-ink">
        <ShieldAlert className="h-6 w-6" aria-hidden="true" />
      </span>
      <div className="mt-3">
        <StatusBadge tone="coral">Platform RBAC Restricted</StatusBadge>
      </div>
      <h1 className="mt-3 font-display text-2xl font-semibold text-navy">
        Access restricted for {areaName}
      </h1>
      <p className="mt-2 text-sm text-navy-muted">
        Platform role <strong className="text-navy">{role}</strong> follows least-privilege bounds
        and does not have permission for <strong>{areaName}</strong>. Switch simulated platform
        roles in the top bar only to preview permitted screens.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link to="/superadmin/dashboard" className="btn-primary">
          Return to Platform Dashboard
        </Link>
      </div>
    </div>
  );
}

export function PlatformGuard({
  permission,
  areaName,
  fallback,
  children,
}: {
  permission: PlatformPermissionId;
  areaName: string;
  fallback?: ReactNode;
  children: ReactNode;
}): JSX.Element {
  const role = useSuperAdminStore((s) => s.platformSession.role);
  if (hasPlatformPermission(role, permission)) {
    return <>{children}</>;
  }
  if (fallback !== undefined) {
    return <>{fallback}</>;
  }
  return <PlatformAccessDenied areaName={areaName} />;
}
