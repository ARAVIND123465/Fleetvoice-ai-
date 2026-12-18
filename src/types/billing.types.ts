import type { UsageResourceType } from './usage.types';

export type BillingCurrency = 'INR' | 'USD' | 'EUR' | 'GBP';

export interface BillingRate {
  resourceType: UsageResourceType;
  label: string;
  unitLabel: string;
  unitRateMinorUnits: number | null; // null if rate unavailable/unconfigured
  currency: BillingCurrency;
}

export interface BillingEstimate {
  currency: BillingCurrency;
  subscriptionBaseMinorUnits: number;
  voiceProcessingMinorUnits: number;
  aiProcessingMinorUnits: number;
  automationMinorUnits: number;
  integrationMinorUnits: number;
  overageMinorUnits: number;
  estimatedMonthlyTotalMinorUnits: number;
  estimatedAnnualTotalMinorUnits: number;
  disclaimer: string;
}

export interface BillingProfile {
  workspaceId: string;
  organizationBillingName: string;
  demoBillingAddress: string;
  country: string;
  state: string;
  city: string;
  postalCode: string;
  billingContactName: string;
  billingContactEmailPlaceholder: string;
  currency: BillingCurrency;
  billingFrequency: 'Monthly' | 'Annual';
  taxRegistrationPlaceholder: string;
  purchaseOrderPlaceholder: string;
  invoiceNotificationEnabled: boolean;
}

export type BillingAlertSeverity = 'Informational' | 'Warning' | 'Critical';

export type BillingAlertTriggerKind =
  | '50% allowance'
  | '75% allowance'
  | '90% allowance'
  | '100% allowance'
  | 'Custom threshold'
  | 'Monthly budget'
  | 'Unexpected spike'
  | 'Estimated overage'
  | 'Upcoming renewal'
  | 'Invoice due';

export interface BillingAlert {
  id: string;
  workspaceId: string;
  name: string;
  triggerKind: BillingAlertTriggerKind;
  resourceType: UsageResourceType | 'budget';
  thresholdPctOrAmount: number;
  recipientRole: string;
  channelPreference: 'In-app Notification Center (Simulated)' | 'Digest Preview Only';
  enabled: boolean;
  lastTriggeredNote?: string;
}

export interface BudgetConfiguration {
  workspaceId: string;
  currency: BillingCurrency;
  monthlyBudgetMinorUnits: number;
  warningThresholdPct: number;
  softCapAlertEnabled: boolean;
  doNotBlockCriticalOps: true;
}

export interface CostEstimationConfiguration {
  monthlySubscriptionMinorUnits: number;
  callsPerDay: number;
  avgCallDurationMinutes: number;
  workingDaysPerMonth: number;
  sttCostPerMinMinorUnits: number;
  ttsCostPerMinMinorUnits: number;
  llmInputCostPer1kTokensMinorUnits: number;
  llmOutputCostPer1kTokensMinorUnits: number;
  telephonyCostPerMinMinorUnits: number;
  workflowRunCostMinorUnits: number;
  monthlyInfrastructureMinorUnits: number;
  currency: 'INR' | 'USD';
}

export interface BillingActivityEntry {
  id: string;
  workspaceId: string;
  timestampLabel: string;
  actor: string;
  category: 'Subscription' | 'Invoice' | 'Payment (Sim)' | 'Alert' | 'Settings';
  summary: string;
}

export type BillingRole =
  | 'Organization Owner'
  | 'Organization Administrator'
  | 'Billing Administrator'
  | 'Finance Viewer'
  | 'Operations Manager'
  | 'Standard Member';

export type BillingActionPermission =
  | 'view:subscription'
  | 'view:usage'
  | 'view:invoices'
  | 'manage:subscription'
  | 'manage:payment-preferences'
  | 'manage:alerts'
  | 'manage:billing-profile'
  | 'export:billing-reports';
