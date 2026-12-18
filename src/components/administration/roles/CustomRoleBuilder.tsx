import { useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { PERMISSION_CATEGORIES, PERMISSION_REGISTRY } from '@/config/permissions';
import { customRoleSchema, type CustomRoleValues } from '@/schemas/role.schema';
import { validateRoleDependencies } from '@/services/permission.service';
import type {
  PermissionCategory,
  PermissionId,
  ResourceAccessScopeType,
} from '@/types/permission.types';
import { PermissionCategoryPanel } from '../permissions/PermissionCategoryPanel';

const STEPS = [
  '1. Role Information',
  '2. Module Access',
  '3. Action Permissions',
  '4. Regional Access Scope',
  '5. Sensitive Restrictions',
  '6. Review and Save',
] as const;

const SCOPE_TYPES: ReadonlyArray<ResourceAccessScopeType> = [
  'Organization-wide',
  'Assigned branch',
  'Assigned region',
  'Assigned department',
  'Explicitly assigned resources',
];

export function CustomRoleBuilder({
  granterAllowed,
  initialValues,
  submitLabel = 'Save Custom Role',
  onSaveRole,
}: {
  granterAllowed: ReadonlySet<PermissionId>;
  initialValues?: Partial<CustomRoleValues>;
  submitLabel?: string;
  onSaveRole: (values: CustomRoleValues) => { ok: boolean; error?: string };
}): JSX.Element {
  const [step, setStep] = useState(0);
  const [selectedModules, setSelectedModules] = useState<PermissionCategory[]>([
    'Fleet',
    'Shipments',
    'Incidents',
  ]);
  const [permSearch, setPermSearch] = useState('');
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    watch,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<CustomRoleValues>({
    resolver: zodResolver(customRoleSchema),
    // Custom roles strictly start with zero permissions by default
    defaultValues: {
      name: initialValues?.name ?? '',
      description: initialValues?.description ?? '',
      defaultScopeType: initialValues?.defaultScopeType ?? 'Assigned branch',
      isApprovalAuthority: initialValues?.isApprovalAuthority ?? false,
      permissions: initialValues?.permissions ?? [],
      sensitiveActionRestrictionsText:
        initialValues?.sensitiveActionRestrictionsText ??
        'Cannot modify organization security policies or bypass human approvals.',
    },
  });

  const permissions = watch('permissions');
  const roleName = watch('name');
  const defaultScopeType = watch('defaultScopeType');
  const isApprovalAuthority = watch('isApprovalAuthority');

  const dependencyWarnings = useMemo(() => validateRoleDependencies(permissions), [permissions]);

  const togglePermission = (id: PermissionId) => {
    const exists = permissions.includes(id);
    const next = exists ? permissions.filter((p) => p !== id) : [...permissions, id];
    setValue('permissions', next, { shouldValidate: true });
  };

  const toggleCategoryBatch = (ids: PermissionId[], checkAll: boolean) => {
    const current = new Set(permissions);
    if (checkAll) {
      ids.forEach((id) => current.add(id));
    } else {
      ids.forEach((id) => current.delete(id));
    }
    setValue('permissions', Array.from(current), { shouldValidate: true });
  };

  const addMissingDependencies = () => {
    const next = new Set(permissions);
    dependencyWarnings.forEach((w) => w.missingDependencies.forEach((d) => next.add(d)));
    setValue('permissions', Array.from(next), { shouldValidate: true });
  };

  const onFormSubmit = (values: CustomRoleValues) => {
    setSubmitError(null);
    const res = onSaveRole(values);
    if (!res.ok) {
      setSubmitError(res.error ?? 'Unable to save custom role.');
    }
  };

  return (
    <form
      onSubmit={handleSubmit(onFormSubmit)}
      className="fv-card space-y-5 p-6 text-xs"
      aria-label="Custom role builder wizard"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy/10 pb-3">
        <div>
          <span className="font-mono text-[10px] font-bold uppercase text-coral-deep">
            Step {step + 1} of {STEPS.length} · Default-Deny Baseline
          </span>
          <h2 className="font-display text-lg font-semibold text-navy">{STEPS[step]}</h2>
        </div>

        <div className="flex flex-wrap gap-1">
          {STEPS.map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => setStep(idx)}
              className={`rounded-lg px-2 py-1 text-[10px] font-semibold ${
                step === idx ? 'bg-navy text-frost' : 'bg-frost text-navy-muted hover:text-navy'
              }`}
            >
              {idx + 1}
            </button>
          ))}
        </div>
      </div>

      {submitError ? (
        <div
          role="alert"
          className="rounded-xl border border-coral-deep/35 bg-coral-soft/25 p-3 font-semibold text-coral-ink"
        >
          {submitError}
        </div>
      ) : null}

      {step === 0 ? (
        <div className="space-y-4">
          <label className="block space-y-1 font-semibold text-navy">
            <span>Custom Role Name</span>
            <input
              type="text"
              placeholder="e.g., Corridor Shift Lead"
              aria-label="Custom role name"
              {...register('name')}
              className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
            />
            {errors.name ? (
              <span className="block text-[11px] text-coral-deep">{errors.name.message}</span>
            ) : null}
          </label>

          <label className="block space-y-1 font-semibold text-navy">
            <span>Role Operational Description</span>
            <textarea
              rows={3}
              aria-label="Custom role description"
              placeholder="Describe corridor or depot duties safely handled by this custom role."
              {...register('description')}
              className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
            />
            {errors.description ? (
              <span className="block text-[11px] text-coral-deep">
                {errors.description.message}
              </span>
            ) : null}
          </label>
        </div>
      ) : null}

      {step === 1 ? (
        <div className="space-y-3">
          <p className="text-navy-muted">
            Select modules highlighted for this custom role. Selected modules focus step 3
            permissions.
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {PERMISSION_CATEGORIES.map((cat) => {
              const active = selectedModules.includes(cat);
              return (
                <label
                  key={cat}
                  className={`flex cursor-pointer items-center gap-2 rounded-xl border p-2.5 font-semibold ${
                    active
                      ? 'border-powder-deep/50 bg-powder-soft/30 text-navy'
                      : 'border-navy/10 bg-frost/40 text-navy-muted'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={() =>
                      setSelectedModules((prev) =>
                        prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat],
                      )
                    }
                    className="accent-coral"
                  />
                  {cat}
                </label>
              );
            })}
          </div>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <input
              type="search"
              aria-label="Search permissions inside custom role builder"
              placeholder="Search permissions (e.g. voice_agents.publish, shipments)..."
              value={permSearch}
              onChange={(e) => setPermSearch(e.target.value)}
              className="min-w-[260px] flex-1 rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
            />
            <span className="rounded-xl bg-powder-soft px-3 py-1.5 font-semibold text-navy">
              {permissions.length} permission(s) selected
            </span>
          </div>

          {dependencyWarnings.length > 0 ? (
            <div
              role="status"
              className="rounded-xl border border-coral-deep/35 bg-coral-soft/25 p-3 text-navy"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong className="inline-flex items-center gap-1.5 text-coral-ink">
                  <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                  Permission Dependency Warning ({dependencyWarnings.length})
                </strong>
                <button
                  type="button"
                  onClick={addMissingDependencies}
                  className="rounded-lg bg-navy px-2.5 py-1 text-[11px] font-semibold text-frost"
                >
                  Auto-Add Required View/Edit Dependencies
                </button>
              </div>
              <ul className="mt-1 list-disc pl-5 text-[11px]">
                {dependencyWarnings.map((w) => (
                  <li key={w.permissionId}>
                    <code>{w.permissionId}</code> recommends prerequisite:{' '}
                    <code>{w.missingDependencies.join(', ')}</code>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="space-y-3">
            {PERMISSION_CATEGORIES.filter((cat) =>
              permSearch.trim() ? true : selectedModules.includes(cat),
            ).map((cat) => {
              const q = permSearch.trim().toLowerCase();
              const perms = PERMISSION_REGISTRY.filter(
                (p) =>
                  p.category === cat &&
                  (!q ||
                    p.id.toLowerCase().includes(q) ||
                    p.label.toLowerCase().includes(q) ||
                    p.category.toLowerCase().includes(q)),
              );
              if (perms.length === 0) return null;
              return (
                <PermissionCategoryPanel
                  key={cat}
                  category={cat}
                  permissions={perms}
                  selected={permissions}
                  granterAllowed={granterAllowed}
                  onTogglePermission={togglePermission}
                  onToggleAllInCategory={toggleCategoryBatch}
                />
              );
            })}
          </div>
        </div>
      ) : null}

      {step === 3 ? (
        <div className="space-y-3">
          <label className="block space-y-1 font-semibold text-navy">
            <span>Default Resource Access Scope</span>
            <select
              aria-label="Default resource access scope"
              {...register('defaultScopeType')}
              className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
            >
              {SCOPE_TYPES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <p className="text-navy-muted">
            Controls whether assigned members view all organization records or strictly filtered
            branch, region, or department records.
          </p>
        </div>
      ) : null}

      {step === 4 ? (
        <div className="space-y-4">
          <label className="flex items-center gap-2 font-semibold text-navy">
            <input type="checkbox" {...register('isApprovalAuthority')} className="accent-coral" />
            Eligible for approval workflows (still subject to self-approval prohibition)
          </label>

          <label className="block space-y-1 font-semibold text-navy">
            <span>Sensitive Action &amp; Delegation Restriction Notes</span>
            <textarea
              rows={3}
              {...register('sensitiveActionRestrictionsText')}
              className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
            />
          </label>
        </div>
      ) : null}

      {step === 5 ? (
        <div className="space-y-3 rounded-2xl border border-powder-deep/35 bg-powder-soft/25 p-4 text-navy">
          <strong className="font-display text-base">
            Review Custom Role: {roleName || '(Unnamed Role)'}
          </strong>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <div>
              <span className="text-navy-muted">Selected Permissions:</span>{' '}
              <strong>{permissions.length}</strong>
            </div>
            <div>
              <span className="text-navy-muted">Default Scope:</span>{' '}
              <strong>{defaultScopeType}</strong>
            </div>
            <div>
              <span className="text-navy-muted">Approval Authority:</span>{' '}
              <strong>{isApprovalAuthority ? 'Yes (Restricted)' : 'No'}</strong>
            </div>
          </div>
          {permissions.length > 0 ? (
            <div className="flex flex-wrap gap-1">
              {permissions.map((p) => (
                <code key={p} className="rounded bg-surface px-1.5 py-0.5 text-[10px]">
                  {p}
                </code>
              ))}
            </div>
          ) : (
            <p className="text-coral-ink">
              Zero permissions selected — role will follow default-deny behavior.
            </p>
          )}
        </div>
      ) : null}

      <div className="flex items-center justify-between border-t border-navy/10 pt-4">
        <button
          type="button"
          disabled={step === 0}
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-navy/15 bg-surface px-3 font-semibold text-navy disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          Back
        </button>

        {step < STEPS.length - 1 ? (
          <button
            type="button"
            onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
            className="btn-primary inline-flex min-h-[36px] items-center gap-1 text-xs"
          >
            Continue
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="submit"
            className="btn-primary inline-flex min-h-[36px] items-center gap-1.5 text-xs"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            {submitLabel}
          </button>
        )}
      </div>
    </form>
  );
}
