import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { MailPlus } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { singleInvitationSchema, type SingleInvitationValues } from '@/schemas/invitation.schema';
import type { Branch, Department } from '@/types/organization.types';
import type { RoleDefinition } from '@/types/permission.types';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';

export function InviteMemberDialog({
  open,
  onOpenChange,
  roles,
  departments,
  branches,
  onInvite,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  roles: ReadonlyArray<RoleDefinition>;
  departments: ReadonlyArray<Department>;
  branches: ReadonlyArray<Branch>;
  onInvite: (
    values: SingleInvitationValues,
    role: RoleDefinition,
  ) => { ok: boolean; error?: string };
}): JSX.Element {
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    reset,
    handleSubmit,
    formState: { errors },
  } = useForm<SingleInvitationValues>({
    resolver: zodResolver(singleInvitationSchema),
    defaultValues: {
      inviteeName: '',
      demoWorkEmail: '',
      roleId: roles.find((r) => r.id === 'ROLE-DISP')?.id ?? roles[0]?.id ?? 'ROLE-DISP',
      departmentId: departments[0]?.id ?? 'DEPT-DISP',
      branchId: branches[0]?.id ?? 'BR-BLR-HQ',
      personalMessage: '',
      expiryDays: 7,
    },
  });

  const handleCreate = (vals: SingleInvitationValues) => {
    setServerError(null);
    const roleDef = roles.find((r) => r.id === vals.roleId);
    if (!roleDef) return;
    const res = onInvite(vals, roleDef);
    if (!res.ok) {
      setServerError(res.error ?? 'Unable to create invitation.');
      return;
    }
    reset();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogTitle className="inline-flex items-center gap-2">
          <MailPlus className="h-4 w-4 text-coral-deep" aria-hidden="true" />
          Invite Team Member (Simulated)
        </DialogTitle>
        <DialogDescription>
          Creates a workspace-scoped demonstration invitation preview without sending emails or real
          tokens.
        </DialogDescription>

        <form onSubmit={handleSubmit(handleCreate)} className="mt-3 space-y-3 text-xs">
          {serverError ? (
            <div
              role="alert"
              className="rounded-xl border border-coral-deep/35 bg-coral-soft/25 p-2.5 font-semibold text-coral-ink"
            >
              {serverError}
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="space-y-1 font-semibold text-navy">
              <span>Employee Name</span>
              <input
                type="text"
                aria-label="Invited employee name"
                {...register('inviteeName')}
                className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
              />
              {errors.inviteeName ? (
                <span className="block text-[11px] text-coral-deep">
                  {errors.inviteeName.message}
                </span>
              ) : null}
            </label>

            <label className="space-y-1 font-semibold text-navy">
              <span>Demonstration Work Email</span>
              <input
                type="email"
                aria-label="Invited employee email"
                {...register('demoWorkEmail')}
                className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
              />
              {errors.demoWorkEmail ? (
                <span className="block text-[11px] text-coral-deep">
                  {errors.demoWorkEmail.message}
                </span>
              ) : null}
            </label>

            <label className="space-y-1 font-semibold text-navy">
              <span>Assigned Role</span>
              <select
                aria-label="Invited role"
                {...register('roleId')}
                className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
              >
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 font-semibold text-navy">
              <span>Department</span>
              <select
                aria-label="Invited department"
                {...register('departmentId')}
                className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
              >
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 font-semibold text-navy">
              <span>Regional Branch</span>
              <select
                aria-label="Invited regional branch"
                {...register('branchId')}
                className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 font-semibold text-navy">
              <span>Expiry Window (Days)</span>
              <input
                type="number"
                min={1}
                max={30}
                {...register('expiryDays')}
                className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
              />
            </label>
          </div>

          <label className="block space-y-1 font-semibold text-navy">
            <span>Optional Onboarding Note</span>
            <textarea
              rows={2}
              {...register('personalMessage')}
              className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
            />
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="rounded-xl border border-navy/15 px-3 py-1.5 font-semibold text-navy"
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary text-xs">
              Create Simulated Invitation
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
