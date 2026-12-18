import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Users } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { bulkInvitationSchema, type BulkInvitationValues } from '@/schemas/invitation.schema';
import type { SingleInvitationValues } from '@/schemas/invitation.schema';
import type { Branch, Department } from '@/types/organization.types';
import type { RoleDefinition } from '@/types/permission.types';

export function BulkInvitationForm({
  roles,
  departments,
  branches,
  onInviteOne,
}: {
  roles: ReadonlyArray<RoleDefinition>;
  departments: ReadonlyArray<Department>;
  branches: ReadonlyArray<Branch>;
  onInviteOne: (
    values: SingleInvitationValues,
    role: RoleDefinition,
  ) => { ok: boolean; error?: string };
}): JSX.Element {
  const [summary, setSummary] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<BulkInvitationValues>({
    resolver: zodResolver(bulkInvitationSchema),
    defaultValues: {
      entriesText: '',
      roleId: roles.find((r) => r.id === 'ROLE-DISP')?.id ?? roles[0]?.id ?? 'ROLE-DISP',
      departmentId: departments[0]?.id ?? 'DEPT-DISP',
      branchId: branches[0]?.id ?? 'BR-BLR-HQ',
      expiryDays: 7,
    },
  });

  const handleBatch = (vals: BulkInvitationValues) => {
    const roleDef = roles.find((r) => r.id === vals.roleId);
    if (!roleDef) return;

    const lines = vals.entriesText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    let created = 0;
    const failed: string[] = [];

    for (const line of lines) {
      const [namePart, emailPart] = line.split(',').map((s) => s.trim());
      if (!namePart || !emailPart || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(emailPart)) {
        failed.push(`Invalid line: "${line}"`);
        continue;
      }
      const res = onInviteOne(
        {
          inviteeName: namePart,
          demoWorkEmail: emailPart,
          roleId: vals.roleId,
          departmentId: vals.departmentId,
          branchId: vals.branchId,
          personalMessage: 'Batch corridor team invite preview.',
          expiryDays: vals.expiryDays,
        },
        roleDef,
      );
      if (res.ok) created += 1;
      else failed.push(res.error ?? emailPart);
    }

    setSummary(
      `Created ${created} simulated invitation(s).${
        failed.length > 0 ? ` Skipped ${failed.length}: ${failed.join(' | ')}` : ''
      }`,
    );
    if (created > 0 && failed.length === 0) reset();
  };

  return (
    <form onSubmit={handleSubmit(handleBatch)} className="fv-card space-y-4 p-5 text-xs">
      <div className="flex items-center gap-2 border-b border-navy/10 pb-2.5">
        <Users className="h-4 w-4 text-coral-deep" aria-hidden="true" />
        <strong className="font-display text-base font-semibold text-navy">
          Multi-Member Batch Invitation Preview
        </strong>
      </div>

      {summary ? (
        <div
          role="status"
          className="rounded-xl border border-powder-deep/35 bg-powder-soft/35 p-3 font-semibold text-navy"
        >
          {summary}
        </div>
      ) : null}

      <label className="block space-y-1 font-semibold text-navy">
        <span>One employee per line ("Full Name, email@demo.example")</span>
        <textarea
          rows={3}
          placeholder="Priya Nair, priya.demo@southernfreight.example"
          {...register('entriesText')}
          className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 font-mono text-navy"
        />
        {errors.entriesText ? (
          <span className="block text-[11px] text-coral-deep">{errors.entriesText.message}</span>
        ) : null}
      </label>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <select
          aria-label="Batch invite role"
          {...register('roleId')}
          className="rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 font-semibold text-navy"
        >
          {roles.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Batch invite department"
          {...register('departmentId')}
          className="rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 font-semibold text-navy"
        >
          {departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Batch invite branch"
          {...register('branchId')}
          className="rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 font-semibold text-navy"
        >
          {branches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
      </div>

      <div className="flex justify-end">
        <button type="submit" className="btn-primary text-xs">
          Create Batch Invitations
        </button>
      </div>
    </form>
  );
}
