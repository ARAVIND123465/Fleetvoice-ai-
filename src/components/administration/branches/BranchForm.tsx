import { zodResolver } from '@hookform/resolvers/zod';
import { MapPinPlus } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { TIMEZONE_OPTIONS } from '@/data/onboarding.mock';
import { branchSchema, type BranchFormValues } from '@/schemas/organization.schema';
import type { OrganizationMember } from '@/types/team.types';

const REGION_LIST = ['Karnataka & South', 'Tamil Nadu', 'Telangana & Deccan', 'Kerala'] as const;

export function BranchForm({
  members,
  initialValues,
  submitLabel = 'Create Regional Office',
  onSubmitValues,
}: {
  members: ReadonlyArray<OrganizationMember>;
  initialValues?: Partial<BranchFormValues>;
  submitLabel?: string;
  onSubmitValues: (vals: BranchFormValues) => void;
}): JSX.Element {
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<BranchFormValues>({
    resolver: zodResolver(branchSchema),
    defaultValues: {
      name: initialValues?.name ?? '',
      region: initialValues?.region ?? 'Karnataka & South',
      demoAddress: initialValues?.demoAddress ?? '',
      timeZone: initialValues?.timeZone ?? TIMEZONE_OPTIONS[0],
      managerMemberId: initialValues?.managerMemberId ?? members[0]?.id ?? null,
      operationalRegions: initialValues?.operationalRegions ?? ['Karnataka & South'],
    },
  });

  const selectedRegions = watch('operationalRegions');

  const toggleRegion = (reg: string) => {
    const next = selectedRegions.includes(reg)
      ? selectedRegions.filter((r) => r !== reg)
      : [...selectedRegions, reg];
    setValue('operationalRegions', next.length > 0 ? next : [reg], { shouldValidate: true });
  };

  return (
    <form
      onSubmit={handleSubmit((vals) => {
        onSubmitValues(vals);
        if (!initialValues) reset();
      })}
      className="fv-card space-y-4 p-5 text-xs"
    >
      <strong className="inline-flex items-center gap-1.5 font-display text-base font-semibold text-navy">
        <MapPinPlus className="h-4 w-4 text-coral-deep" aria-hidden="true" />
        {submitLabel}
      </strong>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="space-y-1 font-semibold text-navy">
          <span>Branch Name</span>
          <input
            type="text"
            aria-label="Branch name"
            {...register('name')}
            className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
          />
          {errors.name ? (
            <span className="block text-[11px] text-coral-deep">{errors.name.message}</span>
          ) : null}
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Primary Region</span>
          <select
            aria-label="Branch region"
            {...register('region')}
            className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
          >
            {REGION_LIST.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Branch Manager</span>
          <select
            aria-label="Branch manager"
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
          <span>Demonstration Address</span>
          <input
            type="text"
            aria-label="Branch address"
            {...register('demoAddress')}
            className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
          />
          {errors.demoAddress ? (
            <span className="block text-[11px] text-coral-deep">{errors.demoAddress.message}</span>
          ) : null}
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold text-navy-muted">Operational Corridors Covered:</span>
        {REGION_LIST.map((reg) => {
          const active = selectedRegions.includes(reg);
          return (
            <button
              key={reg}
              type="button"
              onClick={() => toggleRegion(reg)}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                active
                  ? 'bg-navy text-frost'
                  : 'border border-navy/15 bg-surface text-navy hover:bg-powder-soft'
              }`}
            >
              {reg}
            </button>
          );
        })}
      </div>

      <div className="flex justify-end">
        <button type="submit" className="btn-primary text-xs">
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
