import { z } from 'zod';

const isoDatePattern = /^\d{4}-\d{2}-\d{2}$/;

export const driverFormSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Driver full name is required.')
    .max(60, 'Name must be under 60 characters.'),
  driverCode: z
    .string()
    .trim()
    .min(3, 'Driver ID is required (e.g., DRV-115).')
    .max(20, 'Driver ID must be under 20 characters.'),
  demoPhone: z
    .string()
    .trim()
    .min(8, 'Enter a demonstration phone placeholder (no real PII).')
    .max(20, 'Keep demonstration phone under 20 characters.'),
  email: z
    .string()
    .trim()
    .email('Enter a valid email or leave blank.')
    .optional()
    .or(z.literal('')),
  preferredLanguage: z.enum(['English', 'Tamil', 'Hindi', 'Kannada']),
  spokenLanguages: z
    .array(z.enum(['English', 'Tamil', 'Hindi', 'Kannada']))
    .min(1, 'Select at least one spoken language.'),
  employmentType: z.enum(['Full-time', 'Contract', 'Third-party']),
  region: z.enum(['Karnataka & South', 'Tamil Nadu', 'Telangana & Deccan', 'Kerala']),
  homeDepot: z.string().trim().min(2, 'Home depot is required.'),
  experienceYears: z.coerce
    .number()
    .min(0, 'Experience cannot be negative.')
    .max(55, 'Verify years of experience.'),
  licenseCategory: z.enum(['HMV', 'LMV', 'Reefer-Certified', 'Hazmat-Trailer']),
  demoLicenseNumber: z
    .string()
    .trim()
    .min(5, 'Demonstration license number is required.')
    .max(24, 'Keep license placeholder under 24 characters.'),
  licenseExpiry: z.string().regex(isoDatePattern, 'Enter a valid expiry date (YYYY-MM-DD).'),
  availability: z.enum([
    'Available',
    'Assigned',
    'On duty',
    'Off duty',
    'On leave',
    'Unavailable',
    'Inactive',
  ]),
  emergencyContactPlaceholder: z
    .string()
    .trim()
    .min(3, 'Emergency contact placeholder is required (e.g., Fleet Desk Placeholder).'),
  notes: z.string().max(400, 'Notes cannot exceed 400 characters.').optional(),
});

export type DriverFormValues = z.infer<typeof driverFormSchema>;
