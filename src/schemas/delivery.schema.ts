import { z } from 'zod';

export const etaUpdateSchema = z.object({
  currentEstimatedEta: z.string().trim().min(3, 'Enter updated estimated ETA.'),
  delayDurationMinutes: z.coerce.number().min(0, 'Delay minutes cannot be negative.'),
  delayReason: z.enum([
    'Vehicle breakdown',
    'Traffic delay',
    'Warehouse waiting',
    'Loading delay',
    'Weather disruption',
    'Driver unavailable',
    'Customer unavailable',
    'Other',
  ]),
  proposedRecoveryAction: z.string().trim().min(4, 'Describe proposed operational action.'),
});

export type ETAUpdateFormValues = z.infer<typeof etaUpdateSchema>;

export const deliveryConfirmationSchema = z.object({
  deliveredAt: z.string().trim().min(4, 'Enter delivery timestamp.'),
  recipientNamePlaceholder: z.string().trim().min(2, 'Recipient placeholder name is required.'),
  deliveredPackageCount: z.coerce.number().int().min(0),
  missingPackageCount: z.coerce.number().int().min(0),
  damagedPackageCount: z.coerce.number().int().min(0),
  condition: z.enum(['Intact', 'Partial shortage', 'Minor damage', 'Rejected']),
  confirmationMethod: z.enum([
    'Manual operator confirmation',
    'Simulated driver voice confirmation',
    'Demonstration document reference',
  ]),
  notes: z.string().trim().min(3, 'Enter delivery confirmation notes.'),
  discrepancyReviewedByOperator: z.boolean(),
  documentLabel: z.string().trim().min(3, 'Enter simulated POD reference label.'),
});

export type DeliveryConfirmationFormValues = z.infer<typeof deliveryConfirmationSchema>;
