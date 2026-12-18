import { z } from 'zod';
import { AUTH_METHODS } from './integration.schema';

export const WEBHOOK_EVENT_CATEGORIES = [
  'Shipment created',
  'Shipment status changed',
  'Shipment delayed',
  'Vehicle location updated',
  'Vehicle breakdown reported',
  'Driver check-in completed',
  'Incident created',
  'Incident resolved',
  'Approval completed',
  'Workflow completed',
  'Delivery confirmed',
  'Geofence entered',
  'Geofence exited',
] as const;

export const webhookConfigSchema = z.object({
  name: z.string().trim().min(3, 'Webhook name must be at least 3 characters.'),
  direction: z.enum(['Incoming Preview', 'Outgoing Preview']),
  eventType: z.enum(WEBHOOK_EVENT_CATEGORIES),
  destinationPlaceholder: z
    .string()
    .trim()
    .min(8, 'Enter an example endpoint placeholder (no real webhook traffic is sent).'),
  authPreference: z.enum(AUTH_METHODS),
  signatureVerificationMode: z.enum(['HMAC-SHA256 Preview (Backend Managed)', 'None']),
  retryMaxAttempts: z.coerce.number().int().min(0).max(5),
});

export type WebhookConfigValues = z.infer<typeof webhookConfigSchema>;
