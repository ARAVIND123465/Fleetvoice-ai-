import { zodResolver } from '@hookform/resolvers/zod';
import { Plus } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { departmentSchema, type DepartmentFormValues } from '@/schemas/organization.schema';
import type { Branch } from '@/types/organization.types';
import type { OrganizationMember } from '@/types/team.types';

export function DepartmentForm({
  branches,
  members,
  initialValues,
  submitLabel = 'Create Department',
  onSubmitValues,
}: {
  branches: ReadonlyArray<Branch>;
  members: ReadonlyArray<OrganizationMember>;
  initialValues?: Partial<DepartmentFormValues>;
  submitLabel?: string;
  onSubmitValues: (vals: DepartmentFormValues) => void;
}): JSX.Element {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<DepartmentFormValues>({
    resolver: zodResolver(departmentSchema),
    defaultValues: {
      name: initialValues?.name ?? '',
      description: initialValues?.description ?? '',
      branchId: initialValues?.branchId ?? branches[0]?.id ?? 'BR-BLR-HQ',
      managerMemberId: initialValues?.managerMemberId ?? members[0]?.id ?? null,
    },
  });

  const submitForm = (vals: DepartmentFormValues) => {
    onSubmitValues(vals);
    if (!initialValues) reset();
  };

  return (
    <form onSubmit={handleSubmit(submitForm)} className="fv-card space-y-4 p-5 text-xs">
      <strong className="block font-display text-base font-semibold text-navy">
        {submitLabel}
      </strong>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="space-y-1 font-semibold text-navy">
          <span>Department Name</span>
          <input
            type="text"
            aria-label="Department name"
            {...register('name')}
            className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
          />
          {errors.name ? (
            <span className="block text-[11px] text-coral-deep">{errors.name.message}</span>
          ) : null}
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Primary Branch</span>
          <select
            aria-label="Department branch"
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
          <span>Department Manager</span>
          <select
            aria-label="Department manager"
            {...register('managerMemberId')}
            className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
          >
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.fullName}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Description</span>
          <input
            type="text"
            aria-label="Department description"
            {...register('description')}
            className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
          />
          {errors.description ? (
            <span className="block text-[11px] text-coral-deep">{errors.description.message}</span>
          ) : null}
        </label>
      </div>

      <div className="flex justify-end">
        <button type="submit" className="btn-primary inline-flex items-center gap-1.5 text-xs">
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
