import { z } from 'zod';

export const geofenceFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, 'Geofence name is required (min 3 characters).')
    .max(60, 'Keep geofence name under 60 characters.'),
  geofenceType: z.enum([
    'Warehouse',
    'Distribution center',
    'Fleet depot',
    'Customer delivery location',
    'Operational region',
    'Restricted operational zone',
  ]),
  centerLabel: z.string().trim().min(2, 'Center location label is required.'),
  centerX: z.coerce
    .number()
    .min(40, 'X schematic coordinate must be between 40 and 500.')
    .max(500, 'X schematic coordinate must be between 40 and 500.'),
  centerY: z.coerce
    .number()
    .min(30, 'Y schematic coordinate must be between 30 and 360.')
    .max(360, 'Y schematic coordinate must be between 30 and 360.'),
  radiusKm: z.coerce
    .number()
    .min(1, 'Radius must be at least 1 km.')
    .max(150, 'Demonstration radius cannot exceed 150 km.'),
  region: z.enum(['Karnataka & South', 'Tamil Nadu', 'Telangana & Deccan', 'Kerala']),
  relatedWarehouseId: z.string().optional(),
  enabled: z.boolean(),
  alertOnEntry: z.boolean(),
  alertOnExit: z.boolean(),
  waitingThresholdMin: z.coerce
    .number()
    .int('Enter whole minutes.')
    .min(5, 'Minimum threshold is 5 minutes.')
    .max(480, 'Maximum threshold is 480 minutes.'),
});

export type GeofenceFormValues = z.infer<typeof geofenceFormSchema>;
