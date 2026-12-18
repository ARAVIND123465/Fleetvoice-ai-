import { z } from 'zod';
import { PERMISSION_IDS } from '@/config/permissions';
import type { PermissionId } from '@/types/permission.types';

const permissionEnum = z.enum(PERMISSION_IDS as [PermissionId, ...PermissionId[]]);

export const customRoleSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, 'Role name must be at least 3 characters.')
    .max(50, 'Role name must be 50 characters or fewer.')
    .refine(
      (val) => !/super\s*admin/i.test(val),
      'Platform Super Admin roles belong outside organization administration.',
    ),
  description: z.string().trim().min(6, 'Provide a clear role responsibility description.'),
  defaultScopeType: z.enum([
    'Organization-wide',
    'Assigned branch',
    'Assigned region',
    'Assigned department',
    'Explicitly assigned resources',
  ]),
  isApprovalAuthority: z.boolean(),
  permissions: z.array(permissionEnum),
  sensitiveActionRestrictionsText: z.string().trim().max(300),
});

export type CustomRoleValues = z.infer<typeof customRoleSchema>;
