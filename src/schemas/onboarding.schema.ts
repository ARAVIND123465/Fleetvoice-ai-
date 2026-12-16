import { z } from 'zod';

export const companyProfileSchema = z.object({
  companyName: z.string().trim().min(2, 'Enter your company name (at least 2 characters).'),
  workspaceName: z.string().trim().min(2, 'Enter a workspace display name.'),
  workspaceSlug: z
    .string()
    .trim()
    .min(3, 'Workspace slug must be at least 3 characters.')
    .max(48, 'Workspace slug must be 48 characters or fewer.')
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      'Use lowercase letters, numbers, and hyphens only (no leading or trailing hyphens).',
    ),
  industryType: z.enum([
    'Fleet operator',
    'Transportation company',
    'Freight and cargo',
    'Warehouse operations',
    'Last-mile delivery',
    'Cold-chain logistics',
    'Third-party logistics',
    'Other',
  ]),
  website: z
    .string()
    .trim()
    .refine(
      (val) => val === '' || /^https?:\/\/.+\..+/.test(val),
      'Enter a valid URL starting with https:// or http://, or leave blank.',
    ),
  businessEmail: z.string().trim().email('Enter a valid business email address.'),
  businessPhone: z
    .string()
    .trim()
    .min(7, 'Enter a valid business phone number (at least 7 digits).'),
  country: z.string().trim().min(2, 'Select or enter a country.'),
  state: z.string().trim().min(2, 'Enter your state or region.'),
  city: z.string().trim().min(2, 'Enter your city.'),
  timeZone: z.string().trim().min(2, 'Select a time zone.'),
  companySize: z.string().trim().min(1, 'Select a company size.'),
});

export const fleetConfigurationSchema = z.object({
  vehicleCount: z.coerce
    .number()
    .int()
    .min(1, 'Enter at least 1 vehicle.')
    .max(100000, 'Value is too large.'),
  driverCount: z.coerce
    .number()
    .int()
    .min(1, 'Enter at least 1 driver.')
    .max(100000, 'Value is too large.'),
  monthlyShipments: z.coerce
    .number()
    .int()
    .min(0, 'Enter 0 or more monthly shipments.')
    .max(10000000, 'Value is too large.'),
  operationalRegions: z.array(z.string()),
  ownershipType: z.enum(['Company-owned fleet', 'Third-party fleet', 'Mixed fleet']),
  vehicleCategories: z
    .array(
      z.enum([
        'Mini trucks',
        'Light commercial vehicles',
        'Heavy trucks',
        'Trailers',
        'Containers',
        'Refrigerated vehicles',
        'Delivery vans',
        'Other',
      ]),
    )
    .min(1, 'Select at least one vehicle category.'),
});

export const voicePreferencesSchema = z
  .object({
    languages: z
      .array(z.enum(['English', 'Tamil', 'Hindi', 'Kannada']))
      .min(1, 'Select at least one language for voice calls.'),
    defaultLanguage: z.enum(['English', 'Tamil', 'Hindi', 'Kannada']),
    useCases: z
      .array(
        z.enum([
          'Driver check-ins',
          'Vehicle breakdown reporting',
          'Shipment delay management',
          'Customer ETA updates',
          'Warehouse coordination',
          'Delivery confirmation',
          'Incident escalation',
          'Freight booking assistance',
        ]),
      )
      .min(1, 'Select at least one Voice AI use case.'),
    communicationChannels: z
      .array(z.enum(['Inbound calls', 'Outbound calls', 'Browser-based voice conversations']))
      .min(1, 'Select at least one communication preference.'),
    escalationPreference: z.string().trim().min(1, 'Select an escalation preference.'),
    operatingHours: z.string().trim().min(1, 'Select operating hours.'),
    requireSensitiveApproval: z.boolean(),
    recordingConsent: z.string().trim().min(1, 'Select a recording consent preference.'),
  })
  .refine((data) => data.languages.includes(data.defaultLanguage), {
    message: 'Default language must be one of your selected languages.',
    path: ['defaultLanguage'],
  });

export const teamInvitationSchema = z.object({
  email: z.string().trim().email('Enter a valid team member email address.'),
  fullName: z.string().trim().max(80, 'Name must be 80 characters or fewer.'),
  role: z.enum([
    'Organization Admin',
    'Operations Manager',
    'Fleet Manager',
    'Dispatcher',
    'Analyst',
    'Viewer',
  ]),
});
