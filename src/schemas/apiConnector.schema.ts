import { z } from 'zod';
import { AUTH_METHODS } from './integration.schema';

export const HTTP_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const;

export const MOCK_RESPONSE_PRESETS = [
  '200 Successful',
  '201 Created',
  '400 Invalid request',
  '401 Unauthorized',
  '403 Forbidden',
  '404 Not found',
  '429 Rate limited',
  '500 Server error',
  'Timeout',
] as const;

function isValidJsonObjectString(raw: string): boolean {
  if (!raw.trim()) return true;
  try {
    const parsed: unknown = JSON.parse(raw);
    return typeof parsed === 'object' && parsed !== null;
  } catch {
    return false;
  }
}

export const customApiConnectorSchema = z.object({
  name: z.string().trim().min(3, 'Connector name is required (min 3 chars).'),
  baseUrlPlaceholder: z
    .string()
    .trim()
    .min(8, 'Enter an example URL placeholder (e.g. https://sandbox-tms.example/v1).')
    .refine(
      (v) => v.startsWith('https://') || v.startsWith('http://'),
      'Base URL placeholder must start with https:// or http://.',
    ),
  authMethod: z.enum(AUTH_METHODS),
  endpointPath: z
    .string()
    .trim()
    .min(1)
    .refine((p) => p.startsWith('/'), 'Endpoint path must start with "/".'),
  method: z.enum(HTTP_METHODS),
  timeoutMs: z.coerce.number().int().min(500).max(30000),
  maxRetries: z.coerce.number().int().min(0).max(5),
  sampleRequestBodyJson: z
    .string()
    .refine(isValidJsonObjectString, 'Request body must be valid JSON.'),
});

export type CustomApiConnectorValues = z.infer<typeof customApiConnectorSchema>;

export const apiRequestPlaygroundSchema = z.object({
  connectorId: z.string().min(1),
  method: z.enum(HTTP_METHODS),
  endpointPath: z
    .string()
    .trim()
    .min(1)
    .refine((p) => p.startsWith('/'), 'Path must begin with "/".'),
  headersJson: z.string().refine(isValidJsonObjectString, 'Mock headers must be valid JSON.'),
  queryParamsText: z.string(),
  bodyJson: z.string().refine(isValidJsonObjectString, 'Body must be valid JSON.'),
  scenarioPreset: z.enum(MOCK_RESPONSE_PRESETS),
});

export type ApiRequestPlaygroundValues = z.infer<typeof apiRequestPlaygroundSchema>;
