import { z } from 'zod';

const isoDatePattern = /^\d{4}-\d{2}-\d{2}$/;

export const vehicleFormSchema = z.object({
  registrationNumber: z
    .string()
    .trim()
    .min(4, 'Registration number is required (min 4 characters).')
    .max(20, 'Keep registration number under 20 characters.')
    .regex(/^[A-Z0-9-]+$/i, 'Use uppercase letters, numbers, and hyphens only.'),
  displayName: z
    .string()
    .trim()
    .min(2, 'Vehicle display name is required.')
    .max(60, 'Display name must be under 60 characters.'),
  manufacturer: z.string().trim().min(2, 'Manufacturer is required.'),
  model: z.string().trim().min(1, 'Model is required.'),
  manufacturingYear: z.coerce
    .number()
    .int('Enter a whole year.')
    .min(1995, 'Manufacturing year must be 1995 or later.')
    .max(2027, 'Manufacturing year cannot exceed 2027.'),
  vehicleType: z.enum([
    'Mini truck',
    'Light commercial vehicle',
    'Heavy truck',
    'Trailer',
    'Container truck',
    'Refrigerated vehicle',
    'Delivery van',
    'Other',
  ]),
  fuelType: z.enum(['Diesel', 'CNG', 'Electric', 'Hybrid', 'Petrol']),
  loadCapacity: z.coerce.number().positive('Load capacity must be greater than zero.'),
  capacityUnit: z.enum(['Tons', 'Kg', 'CBM']),
  odometerKm: z.coerce.number().min(0, 'Odometer reading cannot be negative.'),
  ownershipType: z.enum(['Company-owned', 'Leased', 'Third-party']),
  region: z.enum(['Karnataka & South', 'Tamil Nadu', 'Telangana & Deccan', 'Kerala']),
  homeDepot: z.string().trim().min(2, 'Home depot is required.'),
  requiredLicenseCategory: z.enum(['HMV', 'LMV', 'Reefer-Certified', 'Hazmat-Trailer']),
  registrationExpiry: z
    .string()
    .regex(isoDatePattern, 'Enter a valid date (YYYY-MM-DD).'),
  insuranceExpiry: z.string().regex(isoDatePattern, 'Enter a valid date (YYYY-MM-DD).'),
  fitnessExpiry: z.string().regex(isoDatePattern, 'Enter a valid date (YYYY-MM-DD).'),
  permitExpiry: z.string().regex(isoDatePattern, 'Enter a valid date (YYYY-MM-DD).'),
  pollutionExpiry: z.string().regex(isoDatePattern, 'Enter a valid date (YYYY-MM-DD).'),
  notes: z.string().max(400, 'Notes cannot exceed 400 characters.').optional(),
});

export type VehicleFormValues = z.infer<typeof vehicleFormSchema>;
