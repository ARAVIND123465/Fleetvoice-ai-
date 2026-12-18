import type { BillingCurrency } from './billing.types';

export type InvoiceStatus = 'Draft' | 'Open' | 'Paid' | 'Past due' | 'Void' | 'Refunded';

export type InvoiceLineCategory =
  | 'Subscription'
  | 'Voice Usage'
  | 'AI Processing'
  | 'Automation Usage'
  | 'Integration Usage'
  | 'Discount';

export interface InvoiceLineItem {
  id: string;
  invoiceId: string;
  category: InvoiceLineCategory;
  description: string;
  quantity: number;
  unitLabel: string;
  unitRateMinorUnits: number;
  amountMinorUnits: number; // Negative allowed for Discount line items
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  workspaceId: string;
  subscriptionId: string;
  billingPeriodLabel: string;
  issueDateIso: string;
  dueDateIso: string;
  currency: BillingCurrency;
  status: InvoiceStatus;
  lineItems: InvoiceLineItem[];
  subscriptionSubtotalMinorUnits: number;
  usageChargesMinorUnits: number;
  discountsMinorUnits: number;
  subtotalMinorUnits: number;
  taxRatePctPreview: number;
  taxMinorUnits: number;
  totalMinorUnits: number;
  organizationBillingName: string;
  billingAddressSummary: string;
  notes: string;
  isDemonstrationRecord: true;
}

export type PaymentMethodKind =
  'Credit card' | 'Debit card' | 'UPI' | 'Bank transfer' | 'Enterprise invoicing';

export interface PaymentMethodPreview {
  id: string;
  workspaceId: string;
  kind: PaymentMethodKind;
  maskedIdentifier: string; // Fictional preview label ONLY — never stores real PAN/UPI/account
  issuerOrLabel: string;
  isDefault: boolean;
  expiryPreview: string;
  billingContact: string;
  status: 'Active Preview' | 'Expired Preview' | 'Verification Pending (Sim)';
}

export type PaymentTransactionStatus =
  'Pending' | 'Successful' | 'Failed' | 'Cancelled' | 'Refunded';

export type PaymentScenarioKind =
  | 'Successful payment'
  | 'Failed payment'
  | 'Payment pending'
  | 'Payment retry'
  | 'Expired payment method'
  | 'Cancelled checkout'
  | 'Refund preview';

export interface PaymentTransaction {
  id: string;
  workspaceId: string;
  invoiceId: string;
  invoiceNumber: string;
  transactionDateLabel: string;
  paymentMethodLabel: string;
  amountMinorUnits: number;
  currency: BillingCurrency;
  status: PaymentTransactionStatus;
  scenarioKind: PaymentScenarioKind;
  referenceIdentifier: string;
  failureReason?: string;
  timelineSteps: string[];
}
