import { z } from 'zod';

export const billingAlertSchema = z.object({
  name: z.string().trim().min(3, 'Enter a clear alert name.'),
  triggerKind: z.enum([
    '50% allowance',
    '75% allowance',
    '90% allowance',
    '100% allowance',
    'Custom threshold',
    'Monthly budget',
    'Unexpected spike',
    'Estimated overage',
    'Upcoming renewal',
    'Invoice due',
  ]),
  resourceType: z.enum([
    'voice_call_minutes',
    'workflow_executions',
    'llm_input_tokens',
    'llm_output_tokens',
    'api_requests',
    'mcp_tool_executions',
    'document_storage_mb',
    'budget',
  ]),
  thresholdPctOrAmount: z.coerce.number().min(1).max(10000000),
  recipientRole: z.string().trim().min(2),
  channelPreference: z.enum(['In-app Notification Center (Simulated)', 'Digest Preview Only']),
});

export type BillingAlertValues = z.infer<typeof billingAlertSchema>;
