import { z } from 'zod';

export const INTEGRATION_CATEGORY_LIST = [
  'Transportation Management Systems',
  'Fleet Management',
  'GPS and Telematics',
  'ERP',
  'CRM',
  'Communication',
  'Productivity',
  'Voice AI',
  'LLM Providers',
  'Cloud Storage',
  'Developer Tools',
  'REST APIs',
  'Webhooks',
  'MCP Servers',
] as const;

export const AUTH_METHODS = [
  'API Key',
  'Bearer Token',
  'OAuth 2.0',
  'Basic Authentication',
  'Custom Header',
  'None',
] as const;

export const integrationSetupSchema = z.object({
  integrationId: z.string().min(1, 'Select a catalog connector.'),
  connectionName: z
    .string()
    .trim()
    .min(3, 'Connection name must be at least 3 characters.')
    .max(80, 'Keep connection name under 80 characters.'),
  category: z.enum(INTEGRATION_CATEGORY_LIST),
  environment: z.enum(['Development (Sim)', 'Staging (Sim)', 'Production Preview']),
  description: z.string().trim().min(5, 'Add a brief operational purpose.'),
  authMethod: z.enum(AUTH_METHODS),
  selectedScopes: z.array(z.string()).min(1, 'Select at least one least-privilege scope.'),
  timeoutMs: z.coerce.number().int().min(500).max(30000),
  maxRetries: z.coerce.number().int().min(0).max(5),
  readOnlyMode: z.boolean(),
  requireApprovalForWrites: z.boolean(),
  syncMode: z.enum(['Manual', 'Scheduled', 'Event-driven', 'On-demand']),
  targetEntity: z.enum([
    'Shipments',
    'Vehicles',
    'Drivers',
    'Customers',
    'Warehouses',
    'Location records',
    'Incident records',
    'Knowledge documents',
  ]),
});

export type IntegrationSetupValues = z.infer<typeof integrationSetupSchema>;

export const dataMappingRowSchema = z.object({
  sourceField: z
    .string()
    .trim()
    .min(2, 'Source field key is required.')
    .regex(/^[a-zA-Z0-9_.]+$/, 'Use alphanumeric, underscore, or dot notation only.'),
  destinationField: z.string().trim().min(2, 'Select a FleetVoice destination field.'),
  valueType: z.enum(['string', 'number', 'boolean', 'iso-date']),
  required: z.boolean(),
  defaultValue: z.string(),
  dateFormatPreference: z.string().trim().min(2),
});

export type DataMappingRowValues = z.infer<typeof dataMappingRowSchema>;
