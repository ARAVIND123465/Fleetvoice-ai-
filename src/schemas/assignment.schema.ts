import { z } from 'zod';

const isoDatePattern = /^\d{4}-\d{2}-\d{2}$/;

export const assignmentFormSchema = z
  .object({
    vehicleId: z.string().min(1, 'Select a vehicle.'),
    driverId: z.string().min(1, 'Select a driver.'),
    startDate: z.string().regex(isoDatePattern, 'Select a valid start date.'),
    expectedEndDate: z.string().regex(isoDatePattern, 'Select a valid expected end date.'),
    region: z.enum(['Karnataka & South', 'Tamil Nadu', 'Telangana & Deccan', 'Kerala']),
    notes: z.string().max(300, 'Assignment notes must be under 300 characters.').optional(),
  })
  .refine((data) => data.expectedEndDate >= data.startDate, {
    message: 'Expected end date cannot be earlier than the start date.',
    path: ['expectedEndDate'],
  });

export type AssignmentFormValues = z.infer<typeof assignmentFormSchema>;

export const maintenanceFormSchema = z.object({
  vehicleId: z.string().min(1, 'Select a vehicle.'),
  category: z.enum([
    'Preventive service',
    'General inspection',
    'Engine service',
    'Tyre replacement',
    'Brake inspection',
    'Breakdown repair',
    'Other',
  ]),
  scheduledDate: z.string().regex(isoDatePattern, 'Enter a valid scheduled date.'),
  odometerKm: z.coerce.number().min(0, 'Odometer reading cannot be negative.'),
  serviceProvider: z.string().trim().min(2, 'Service provider placeholder is required.'),
  estimatedCostInr: z.coerce.number().min(0, 'Estimated cost cannot be negative.'),
  finalCostInr: z.coerce.number().min(0).optional(),
  status: z.enum(['Scheduled', 'In progress', 'Completed', 'Cancelled', 'Overdue']),
  description: z.string().trim().min(5, 'Enter maintenance work description.'),
  relatedIncidentId: z.string().optional(),
});

export type MaintenanceFormValues = z.infer<typeof maintenanceFormSchema>;
