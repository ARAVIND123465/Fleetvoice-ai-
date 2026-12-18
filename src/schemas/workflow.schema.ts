import { z } from 'zod';

export const createWorkflowSchema = z.object({
  name: z
    .string()
    .trim()
    .min(4, 'Workflow name is required (minimum 4 characters).')
    .max(80, 'Keep workflow name under 80 characters.'),
  description: z
    .string()
    .trim()
    .min(10, 'Provide an operational description (minimum 10 characters).'),
  category: z.enum([
    'Breakdown Recovery',
    'Shipment Delay',
    'Driver Check-In',
    'Warehouse Coordination',
    'Customer ETA',
    'Delivery Confirmation',
    'Cargo & Damage',
    'Compliance & Maintenance',
    'Approval & Escalation',
    'Custom',
  ]),
  region: z.enum(['Karnataka & South', 'Tamil Nadu', 'Telangana & Deccan', 'Kerala']),
  templateId: z.string().min(1),
});

export type CreateWorkflowValues = z.infer<typeof createWorkflowSchema>;

export const workflowSettingsSchema = z.object({
  name: z.string().trim().min(4, 'Workflow name must be at least 4 characters.'),
  description: z.string().trim().min(8, 'Description is required.'),
  category: z.enum([
    'Breakdown Recovery',
    'Shipment Delay',
    'Driver Check-In',
    'Warehouse Coordination',
    'Customer ETA',
    'Delivery Confirmation',
    'Cargo & Damage',
    'Compliance & Maintenance',
    'Approval & Escalation',
    'Custom',
  ]),
  region: z.enum(['Karnataka & South', 'Tamil Nadu', 'Telangana & Deccan', 'Kerala']),
  executionTimeoutSeconds: z.coerce
    .number()
    .int()
    .min(10, 'Minimum timeout is 10 seconds.')
    .max(600, 'Maximum demo timeout is 600 seconds.'),
  maxRetryAttempts: z.coerce
    .number()
    .int()
    .min(0)
    .max(5, 'Bounded retries cannot exceed 5 attempts.'),
  maxExecutionSteps: z.coerce
    .number()
    .int()
    .min(2)
    .max(50, 'Maximum simulated steps bounded at 50.'),
  maxRunsPerHourDemo: z.coerce.number().int().min(1).max(200),
  notifyOnFailure: z.boolean(),
  requireApprovalForSensitiveActions: z.boolean(),
});

export type WorkflowSettingsValues = z.infer<typeof workflowSettingsSchema>;
