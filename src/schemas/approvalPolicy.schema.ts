import { z } from 'zod';

export const approvalPolicySchema = z.object({
  policyName: z.string().trim().min(3, 'Enter a clear policy name.').max(80),
  actionCategory: z.enum([
    'Replacement vehicle assignment',
    'Roadside assistance request',
    'Recovery expense approval',
    'Shipment rerouting',
    'Cargo transfer',
    'Freight booking',
    'Customer notification',
    'Sensitive data access',
    'External integration write',
    'High-impact workflow execution',
  ]),
  mode: z.enum(['Single-stage', 'Multi-stage']),
  primaryApproverRoleId: z.string().trim().min(2, 'Select an approver role.'),
  secondaryApproverRoleId: z.string().optional(),
  applicableRegion: z.string().trim().min(2),
  applicableDepartmentId: z.string().trim().min(2),
  thresholdAmountLabel: z.string().trim().min(2, 'Specify a threshold or rule summary.'),
  timeoutMinutes: z.coerce.number().int().min(5).max(1440),
  escalationRoleName: z.string().trim().min(2),
  disallowSelfApproval: z.boolean(),
  cannotBypassSafetyRestrictions: z.boolean(),
});

export type ApprovalPolicyFormValues = z.infer<typeof approvalPolicySchema>;
