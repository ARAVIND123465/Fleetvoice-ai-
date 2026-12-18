import type { ReactNode } from 'react';
import { Lock, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePermissions } from '@/hooks/usePermissions';
import type { PermissionId } from '@/types/permission.types';
import { PermissionDenied } from '@/components/shared/PermissionDenied';

export function PermissionDeniedPage({ moduleName }: { moduleName: string }): JSX.Element {
  return <PermissionDenied moduleName={moduleName} />;
}

export function PermissionGuard({
  permission,
  anyOf,
  fallback,
  children,
}: {
  permission?: PermissionId;
  anyOf?: ReadonlyArray<PermissionId>;
  fallback?: ReactNode;
  children: ReactNode;
}): JSX.Element {
  const { hasPermission, hasAnyPermission, currentRoleDef } = usePermissions();

  const allowed = permission ? hasPermission(permission) : anyOf ? hasAnyPermission(anyOf) : false;

  if (allowed) {
    return <>{children}</>;
  }

  if (fallback !== undefined) {
    return <>{fallback}</>;
  }

  return (
    <div
      role="status"
      className="fv-card flex items-start gap-3 border-coral-deep/30 bg-coral-soft/20 p-4 text-xs text-navy"
    >
      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-coral-deep" aria-hidden="true" />
      <div>
        <strong className="block font-semibold">
          Action Restricted for Role: {currentRoleDef.name}
        </strong>
        <p className="mt-0.5 text-navy-muted">
          Permission "{permission ?? anyOf?.join(' | ')}" is not granted in this simulated session.
          Note: Frontend permission checks are UI demonstrations only and are not a real security
          boundary.
        </p>
      </div>
    </div>
  );
}

export function RestrictedAction({
  permission,
  label,
  disabledTitle,
  children,
}: {
  permission: PermissionId;
  label?: string;
  disabledTitle?: string;
  children: ReactNode;
}): JSX.Element {
  const { hasPermission } = usePermissions();

  if (hasPermission(permission)) {
    return <>{children}</>;
  }

  return (
    <span
      title={disabledTitle ?? `Requires ${permission} permission (Frontend preview control)`}
      className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-xl border border-navy/15 bg-frost/80 px-3 py-1.5 text-xs font-semibold text-navy-muted opacity-75"
    >
      <Lock className="h-3.5 w-3.5 text-coral-deep" aria-hidden="true" />
      {label ?? 'Restricted Action'}
    </span>
  );
}

export function ProtectedRoute({
  permission,
  moduleName,
  children,
}: {
  permission: PermissionId;
  moduleName: string;
  children: ReactNode;
}): JSX.Element {
  const { hasPermission } = usePermissions();
  if (!hasPermission(permission)) {
    return (
      <div className="space-y-4">
        <PermissionDenied moduleName={moduleName} />
        <div className="text-center text-xs">
          <Link to="/app/profile" className="font-semibold text-coral-deep hover:underline">
            Switch Simulated Role in Profile Settings →
          </Link>
        </div>
      </div>
    );
  }
  return <>{children}</>;
}
