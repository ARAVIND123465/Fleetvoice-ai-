import type { ReactNode } from 'react';
import { ShieldAlert } from 'lucide-react';
import { usePlanEntitlements } from '@/hooks/usePlanEntitlements';
import type { BillingActionPermission } from '@/types/billing.types';

export function BillingPermissionGuard({
  permission,
  fallbackText,
  children,
}: {
  permission: BillingActionPermission;
  fallbackText?: string;
  children: ReactNode;
}): JSX.Element {
  const { effectiveBillingRole, canBillingAction } = usePlanEntitlements();

  if (canBillingAction(permission)) {
    return <>{children}</>;
  }

  return (
    <div
      role="status"
      className="fv-card flex items-start gap-2.5 border-coral-deep/30 bg-coral-soft/20 p-4 text-xs text-navy"
    >
      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-coral-deep" aria-hidden="true" />
      <div>
        <strong className="block font-semibold">
          Action Restricted for Mock Role: {effectiveBillingRole}
        </strong>
        <p className="mt-0.5 text-navy-muted">
          {fallbackText ??
            'Permission "' +
              permission +
              '" requires Organization Owner, Organization Administrator, or Billing Administrator role. Frontend permissions are demonstration controls only.'}
        </p>
      </div>
    </div>
  );
}
