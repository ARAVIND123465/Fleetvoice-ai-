import { z } from 'zod';

export const tripFormSchema = z.object({
  tripName: z
    .string()
    .trim()
    .min(3, 'Trip name is required (e.g., NH-44 Peenya-Coimbatore Linehaul).')
    .max(80, 'Keep trip name under 80 characters.'),
  origin: z.string().trim().min(2, 'Trip origin is required.'),
  destination: z.string().trim().min(2, 'Trip destination is required.'),
  region: z.enum(['Karnataka & South', 'Tamil Nadu', 'Telangana & Deccan', 'Kerala']),
  departureTime: z.string().trim().min(3, 'Enter planned departure time.'),
  expectedArrival: z.string().trim().min(3, 'Enter planned expected arrival.'),
  estimatedDistanceKm: z.coerce.number().positive('Distance must be greater than zero.'),
  assignedVehicleId: z.string().optional(),
  assignedDriverId: z.string().optional(),
  shipmentIds: z.array(z.string()),
  notes: z.string().max(300).optional(),
});

export type TripFormValues = z.infer<typeof tripFormSchema>;
