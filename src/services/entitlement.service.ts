import { SUBSCRIPTION_PLANS } from '@/data/subscriptionPlans.mock';
import type { BillingActionPermission, BillingRole } from '@/types/billing.types';
import type { PlanEntitlement, SubscriptionTierId } from '@/types/subscription.types';
import type { OrganizationRole } from '@/types/workspace.types';

const BILLING_ROLE_PERMISSION_MAP: Readonly<
  Record<BillingRole, ReadonlyArray<BillingActionPermission>>
> = {
  'Organization Owner': [
    'view:subscription',
    'view:usage',
    'view:invoices',
    'manage:subscription',
    'manage:payment-preferences',
    'manage:alerts',
    'manage:billing-profile',
    'export:billing-reports',
  ],
  'Organization Administrator': [
    'view:subscription',
    'view:usage',
    'view:invoices',
    'manage:subscription',
    'manage:payment-preferences',
    'manage:alerts',
    'manage:billing-profile',
    'export:billing-reports',
  ],
  'Billing Administrator': [
    'view:subscription',
    'view:usage',
    'view:invoices',
    'manage:subscription',
    'manage:payment-preferences',
    'manage:alerts',
    'manage:billing-profile',
    'export:billing-reports',
  ],
  'Finance Viewer': ['view:subscription', 'view:usage', 'view:invoices', 'export:billing-reports'],
  'Operations Manager': ['view:usage', 'view:subscription'],
  'Standard Member': [],
};

export function mapOrgRoleToBillingRole(
  orgRole: OrganizationRole,
  overrideMockRole?: BillingRole | null,
): BillingRole {
  if (overrideMockRole) return overrideMockRole;
  switch (orgRole) {
    case 'Organization Owner':
      return 'Organization Owner';
    case 'Organization Admin':
      return 'Organization Administrator';
    case 'Operations Manager':
      return 'Operations Manager';
    case 'Analyst':
      return 'Finance Viewer';
    default:
      return 'Standard Member';
  }
}

export function hasBillingPermission(
  role: BillingRole,
  permission: BillingActionPermission,
): boolean {
  return BILLING_ROLE_PERMISSION_MAP[role].includes(permission);
}

export function getEffectivePlanEntitlements(
  planId: SubscriptionTierId,
  overrides?: Partial<PlanEntitlement>,
): PlanEntitlement {
  const base = SUBSCRIPTION_PLANS[planId].entitlements;
  if (!overrides) return base;
  return { ...base, ...overrides };
}

export type FeatureEntitlementKey =
  | 'knowledgeBaseRag'
  | 'workflowBuilder'
  | 'predictiveIntelligence'
  | 'mcpConnectorStudio'
  | 'advancedAnalytics'
  | 'customIntegrations';

export function checkFeatureEntitlement(
  entitlements: PlanEntitlement,
  featureKey: FeatureEntitlementKey,
): { allowed: boolean; requiredTierHint: string } {
  switch (featureKey) {
    case 'workflowBuilder':
      return { allowed: entitlements.hasWorkflowBuilder, requiredTierHint: 'Starter+' };
    case 'knowledgeBaseRag':
      return { allowed: entitlements.hasKnowledgeBaseRag, requiredTierHint: 'Professional+' };
    case 'predictiveIntelligence':
      return { allowed: entitlements.hasPredictiveIntelligence, requiredTierHint: 'Professional+' };
    case 'advancedAnalytics':
      return { allowed: entitlements.hasAdvancedAnalytics, requiredTierHint: 'Professional+' };
    case 'customIntegrations':
      return { allowed: entitlements.hasCustomIntegrations, requiredTierHint: 'Professional+' };
    case 'mcpConnectorStudio':
      return { allowed: entitlements.hasMcpConnectorStudio, requiredTierHint: 'Enterprise' };
  }
}
