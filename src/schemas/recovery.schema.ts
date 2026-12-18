import { z } from 'zod';

export const recoveryActionStepSchema = z.object({
  title: z.string().trim().min(4, 'Action step title must be at least 4 characters.'),
  description: z.string().trim().min(6, 'Provide clear operational instructions.'),
  assignedOperator: z.string().trim().min(2, 'Assign an operator role or name.'),
  requiredApprovalId: z.string().optional(),
});

export type RecoveryActionStepValues = z.infer<typeof recoveryActionStepSchema>;

export const recoveryPlanHeaderSchema = z.object({
  objective: z.string().trim().min(6, 'Recovery plan objective is required.'),
  estimatedCompletionTime: z.string().trim().min(2, 'Estimated completion time is required.'),
  expectedOperationalOutcome: z.string().trim().min(6, 'Expected operational outcome is required.'),
});

export type RecoveryPlanHeaderValues = z.infer<typeof recoveryPlanHeaderSchema>;
