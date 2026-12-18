import { z } from 'zod';
import { AUTH_METHODS } from './integration.schema';

export const MCP_TRANSPORTS = [
  'Streamable HTTP (Planned)',
  'Local stdio preview (Planned)',
  'Legacy HTTP + SSE preview (Planned)',
] as const;

export const mcpServerSchema = z.object({
  name: z.string().trim().min(3, 'MCP server name must be at least 3 characters.'),
  description: z.string().trim().min(8, 'Provide a clear operational purpose.'),
  endpointPlaceholder: z.string().trim().min(5, 'Enter an example MCP endpoint URI placeholder.'),
  transport: z.enum(MCP_TRANSPORTS),
  authPreference: z.enum(AUTH_METHODS),
  connectionTimeoutMs: z.coerce.number().int().min(500).max(15000),
  requestTimeoutMs: z.coerce.number().int().min(500).max(30000),
  maxRetries: z.coerce.number().int().min(0).max(5),
  enableTools: z.boolean(),
  enableResources: z.boolean(),
  enablePrompts: z.boolean(),
});

export type McpServerValues = z.infer<typeof mcpServerSchema>;
