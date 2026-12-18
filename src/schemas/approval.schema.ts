import { z } from 'zod';

export const approvalDecisionSchema = z.object({
  reasonOrNote: z.string().trim().min(5, 'Provide a clear reason or approval note (min 5 chars).'),
});

export type ApprovalDecisionValues = z.infer<typeof approvalDecisionSchema>;
