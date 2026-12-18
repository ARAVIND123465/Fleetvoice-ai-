export type SubscriptionTierId = 'starter' | 'professional' | 'enterprise';

export type SubscriptionStatus =
  'Trial' | 'Active' | 'Past due' | 'Paused' | 'Cancellation scheduled' | 'Cancelled' | 'Expired';

export type BillingCycle = 'Monthly' | 'Annual';

export interface BillingPeriod {
  id: string;
  label: string;
  startDateIso: string;
  endDateIso: string;
}

export interface PlanFeature {
  id: string;
  label: string;
  includedInStarter: boolean;
  includedInProfessional: boolean;
  includedInEnterprise: boolean;
}

export interface PlanEntitlement {
  maxVoiceAgents: number | null; // null = Unlimited / Custom
  maxActiveVehicles: number | null;
  maxTeamMembers: number | null;
  maxIntegrations: number | null;
  includedVoiceMinutesPerMonth: number | null;
  includedWorkflowExecutionsPerMonth: number | null;
  includedAiTokensPerMonth: number | null;
  includedKnowledgeStorageMb: number | null;
  hasKnowledgeBaseRag: boolean;
  hasWorkflowBuilder: boolean;
  hasPredictiveIntelligence: boolean;
  hasMcpConnectorStudio: boolean;
  hasAdvancedAnalytics: boolean;
  hasCustomIntegrations: boolean;
  supportTierLabel: string;
}

export interface SubscriptionPlan {
  id: SubscriptionTierId;
  name: string;
  displayBadge: 'Starter (Custom)' | 'Professional (Custom)' | 'Enterprise (Custom)';
  pricingDisplayLabel: 'Custom';
  monthlyEstimateMinorInr: number | null; // Simulation benchmark only; UI preserves Custom Pricing!
  annualEstimateMinorInr: number | null;
  tagline: string;
  summary: string;
  highlights: ReadonlyArray<string>;
  entitlements: PlanEntitlement;
  isRecommended?: boolean;
}

export interface OrganizationSubscription {
  id: string;
  workspaceId: string;
  organizationName: string;
  planId: SubscriptionTierId;
  status: SubscriptionStatus;
  billingCycle: BillingCycle;
  startDateIso: string;
  currentPeriod: BillingPeriod;
  renewalDateIso: string;
  cancellationScheduledForIso?: string | null;
  cancellationReason?: string;
  pauseReason?: string;
  customOverrides?: Partial<PlanEntitlement>;
  lastUpdatedLabel: string;
}

export interface SubscriptionChangeRequest {
  id: string;
  workspaceId: string;
  subscriptionId: string;
  fromPlanId: SubscriptionTierId;
  toPlanId: SubscriptionTierId;
  targetCycle: BillingCycle;
  effectiveDatePreview: string;
  prorationEstimateMinorUnits: number;
  currency: 'INR' | 'USD';
  exceedsDowngradeLimits: boolean;
  limitWarnings: string[];
  requestedBy: string;
  requestedAt: string;
  status: 'Preview' | 'Applied (Simulated)' | 'Cancelled';
}
