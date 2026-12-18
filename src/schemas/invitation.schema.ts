import { z } from 'zod';

export const singleInvitationSchema = z.object({
  inviteeName: z.string().trim().min(2, 'Enter the employee full name.'),
  demoWorkEmail: z.string().trim().email('Enter a valid demonstration work email.'),
  roleId: z.string().trim().min(2, 'Select an organization role.'),
  departmentId: z.string().trim().min(2, 'Select a department.'),
  branchId: z.string().trim().min(2, 'Select a regional branch.'),
  personalMessage: z.string().trim().max(240, 'Message must be 240 characters or fewer.'),
  expiryDays: z.coerce.number().int().min(1).max(30),
});

export type SingleInvitationValues = z.infer<typeof singleInvitationSchema>;

export const bulkInvitationSchema = z.object({
  entriesText: z.string().trim().min(5, 'Paste at least one "Name, email@demo.example" line.'),
  roleId: z.string().trim().min(2, 'Select a default role for the batch.'),
  departmentId: z.string().trim().min(2, 'Select a department for the batch.'),
  branchId: z.string().trim().min(2, 'Select a regional branch.'),
  expiryDays: z.coerce.number().int().min(1).max(30),
});

export type BulkInvitationValues = z.infer<typeof bulkInvitationSchema>;
