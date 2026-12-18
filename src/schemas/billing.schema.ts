import { z } from 'zod';

const POTENTIAL_PAN_RE = /\b(?:\d[ -]*?){13,19}\b/;
const REAL_UPI_OR_IFSC_RE = /@(okicici|oksbi|okaxis|ybl|paytm)/i;

export const billingProfileSchema = z.object({
  organizationBillingName: z.string().trim().min(2, 'Enter an organization billing name.'),
  demoBillingAddress: z.string().trim().min(4, 'Enter a demonstration billing address.'),
  country: z.string().trim().min(2),
  state: z.string().trim().min(2),
  city: z.string().trim().min(2),
  postalCode: z.string().trim().min(3),
  billingContactName: z.string().trim().min(2, 'Enter a billing contact name.'),
  billingContactEmailPlaceholder: z
    .string()
    .trim()
    .email('Enter a placeholder billing contact email.'),
  currency: z.enum(['INR', 'USD', 'EUR', 'GBP']),
  billingFrequency: z.enum(['Monthly', 'Annual']),
  taxRegistrationPlaceholder: z.string().trim().max(40),
  purchaseOrderPlaceholder: z.string().trim().max(40),
  invoiceNotificationEnabled: z.boolean(),
});

export type BillingProfileValues = z.infer<typeof billingProfileSchema>;

export const paymentMethodPreviewSchema = z.object({
  kind: z.enum(['Credit card', 'Debit card', 'UPI', 'Bank transfer', 'Enterprise invoicing']),
  issuerOrLabel: z.string().trim().min(2, 'Enter a fictional payment method label.'),
  maskedIdentifier: z
    .string()
    .trim()
    .min(4, 'Enter a masked placeholder identifier (e.g. Demo Visa •••• 0000).')
    .refine(
      (val) => !POTENTIAL_PAN_RE.test(val) && !REAL_UPI_OR_IFSC_RE.test(val),
      'Do NOT enter full card numbers or real UPI handles — use masked demonstration labels only.',
    ),
  expiryPreview: z.string().trim().min(4, 'Enter an illustrative expiry (e.g. 12/2029).'),
  billingContact: z.string().trim().min(2, 'Enter billing contact label.'),
});

export type PaymentMethodPreviewValues = z.infer<typeof paymentMethodPreviewSchema>;

export const billingCostConfigSchema = z.object({
  monthlySubscriptionMinorUnits: z.coerce.number().int().min(0),
  callsPerDay: z.coerce.number().int().min(0).max(50000),
  avgCallDurationMinutes: z.coerce.number().min(0.5).max(30),
  workingDaysPerMonth: z.coerce.number().int().min(1).max(31),
  sttCostPerMinMinorUnits: z.coerce.number().int().min(0),
  ttsCostPerMinMinorUnits: z.coerce.number().int().min(0),
  llmInputCostPer1kTokensMinorUnits: z.coerce.number().int().min(0),
  llmOutputCostPer1kTokensMinorUnits: z.coerce.number().int().min(0),
  telephonyCostPerMinMinorUnits: z.coerce.number().int().min(0),
  workflowRunCostMinorUnits: z.coerce.number().int().min(0),
  monthlyInfrastructureMinorUnits: z.coerce.number().int().min(0),
  currency: z.enum(['INR', 'USD']),
});

export type BillingCostConfigValues = z.infer<typeof billingCostConfigSchema>;
