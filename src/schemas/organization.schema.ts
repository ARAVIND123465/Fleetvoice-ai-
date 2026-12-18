import { z } from 'zod';

export const organizationProfileSettingsSchema = z.object({
  organizationName: z.string().trim().min(2, 'Enter an organization name.'),
  workspaceDisplayName: z.string().trim().min(2, 'Enter a workspace display name.'),
  workspaceSlug: z
    .string()
    .trim()
    .min(3)
    .max(48)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers, and hyphens only.'),
  industry: z.enum([
    'Fleet operator',
    'Transportation company',
    'Freight and cargo',
    'Warehouse operations',
    'Last-mile delivery',
    'Cold-chain logistics',
    'Third-party logistics',
    'Other',
  ]),
  companySize: z.string().trim().min(1),
  demoBusinessEmail: z.string().trim().email('Enter a valid demonstration business email.'),
  demoBusinessPhone: z.string().trim().min(6, 'Enter a placeholder phone label.'),
  website: z
    .string()
    .trim()
    .refine((v) => v === '' || /^https?:\/\/.+\..+/.test(v), 'Enter a valid URL or leave blank.'),
  country: z.string().trim().min(2),
  state: z.string().trim().min(2),
  city: z.string().trim().min(2),
  timeZone: z.string().trim().min(2),
  defaultLanguage: z.enum(['English', 'Tamil', 'Hindi', 'Kannada']),
  description: z.string().trim().max(320),
});

export type OrganizationProfileSettingsValues = z.infer<typeof organizationProfileSettingsSchema>;

export const workspaceSettingsSchema = z.object({
  workspaceName: z.string().trim().min(2, 'Enter workspace name.'),
  workspaceDescription: z.string().trim().max(240),
  defaultLandingPage: z.enum([
    '/app/dashboard',
    '/app/live-calls',
    '/app/incidents',
    '/app/shipments',
    '/app/analytics',
  ]),
  defaultOperationalRegion: z.string().trim().min(2),
  defaultTimeZone: z.string().trim().min(2),
  dateFormat: z.enum(['DD/MM/YYYY', 'YYYY-MM-DD', 'MM/DD/YYYY']),
  timeFormat: z.enum(['24-hour', '12-hour']),
  weightUnit: z.enum(['kg', 'tonnes', 'lbs']),
  distanceUnit: z.enum(['km', 'miles']),
  currencyPreference: z.enum(['INR', 'USD', 'EUR', 'GBP']),
  defaultLanguage: z.enum(['English', 'Tamil', 'Hindi', 'Kannada']),
  desktopBannerAlerts: z.boolean(),
});

export type WorkspaceSettingsValues = z.infer<typeof workspaceSettingsSchema>;

export const departmentSchema = z.object({
  name: z.string().trim().min(2, 'Enter a department name.').max(60),
  description: z
    .string()
    .trim()
    .min(4, 'Describe department operational responsibilities.')
    .max(200),
  branchId: z.string().trim().min(2, 'Assign a primary regional branch.'),
  managerMemberId: z.string().nullable(),
});

export type DepartmentFormValues = z.infer<typeof departmentSchema>;

export const branchSchema = z.object({
  name: z.string().trim().min(2, 'Enter a regional office or branch name.').max(80),
  region: z.string().trim().min(2, 'Select an operational region.'),
  demoAddress: z.string().trim().min(4, 'Enter a demonstration office address.'),
  timeZone: z.string().trim().min(2),
  managerMemberId: z.string().nullable(),
  operationalRegions: z.array(z.string()).min(1, 'Select at least one operational region.'),
});

export type BranchFormValues = z.infer<typeof branchSchema>;

export const voiceAIDefaultsSchema = z.object({
  defaultLanguage: z.enum(['English', 'Tamil', 'Hindi', 'Kannada']),
  enabledLanguages: z
    .array(z.enum(['English', 'Tamil', 'Hindi', 'Kannada']))
    .min(1, 'Select at least one enabled language.'),
  defaultVoiceProviderPref: z.string().trim().min(2),
  defaultSpeechProviderPref: z.string().trim().min(2),
  defaultLlmProviderPref: z.string().trim().min(2),
  defaultCallDurationLimitMinutes: z.coerce.number().int().min(1).max(30),
  operatingHours: z.string().trim().min(2),
  humanEscalationPreference: z.string().trim().min(4),
  recordingConsentNotice: z.string().trim().min(4),
  conversationRetentionDays: z.coerce.number().int().min(7).max(730),
  requireApprovalForSensitiveActions: z.boolean(),
});

export type VoiceAIDefaultsValues = z.infer<typeof voiceAIDefaultsSchema>;
