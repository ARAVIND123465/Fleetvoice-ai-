import { z } from 'zod';

export const nodeParameterSchema = z.object({
  label: z
    .string()
    .trim()
    .min(2, 'Node label is required (min 2 characters).')
    .max(64, 'Keep node label concise.'),
  subtitle: z.string().trim().max(90),
  notes: z.string().trim().optional(),
  timeoutSeconds: z.coerce.number().int().min(5).max(300).optional(),
  maxRetries: z.coerce.number().int().min(0).max(5).optional(),
  waitDurationSeconds: z.coerce.number().int().min(1).max(300).optional(),
  confidenceThreshold: z.coerce.number().min(0.1).max(1).optional(),
  estimatedCostInr: z.coerce.number().min(0).max(500000).optional(),
  continueOnFail: z.boolean().optional(),
});

export type NodeParameterValues = z.infer<typeof nodeParameterSchema>;
