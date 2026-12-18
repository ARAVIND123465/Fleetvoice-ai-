import { useMemo } from 'react';
import {
  checkFeatureEntitlement,
  getEffectivePlanEntitlements,
  hasBillingPermission,
  mapOrgRoleToBillingRole,
  type FeatureEntitlementKey,
} from '@/services/entitlement.service';
import { useAuthStore } from '@/stores/auth.store';
import { useBillingStore } from '@/stores/billing.store';
import type { BillingActionPermission } from '@/types/billing.types';
import { useSubscription } from './useSubscription';

export function usePlanEntitlements() {
  const { subscription, currentPlan } = useSubscription();
  const orgRole = useAuthStore((s) => s.user.role);
  const mockBillingRoleOverride = useBillingStore((s) => s.mockBillingRoleOverride);

  const entitlements = useMemo(
    () => getEffectivePlanEntitlements(subscription.planId, subscription.customOverrides),
    [subscription.planId, subscription.customOverrides],
  );

  const effectiveBillingRole = useMemo(
    () => mapOrgRoleToBillingRole(orgRole, mockBillingRoleOverride),
    [orgRole, mockBillingRoleOverride],
  );

  return {
    subscription,
    currentPlan,
    entitlements,
    effectiveBillingRole,
    canFeature: (feature: FeatureEntitlementKey) => checkFeatureEntitlement(entitlements, feature),
    canBillingAction: (action: BillingActionPermission) =>
      hasBillingPermission(effectiveBillingRole, action),
  };
}
