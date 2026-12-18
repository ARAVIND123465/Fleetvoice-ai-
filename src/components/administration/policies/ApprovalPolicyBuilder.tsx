import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { ShieldCheck } from 'lucide-react';
import { useForm } from 'react-hook-form';
import {
  approvalPolicySchema,
  type ApprovalPolicyFormValues,
} from '@/schemas/approvalPolicy.schema';
import type { Department } from '@/types/organization.types';
import type { RoleDefinition } from '@/types/permission.types';
import type { ApprovalActionCategory } from '@/types/settings.types';

const ACTION_CATEGORIES: ReadonlyArray<ApprovalActionCategory> = [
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
];

export function ApprovalPolicyBuilder({
  roles,
  departments,
  canManage,
  onCreatePolicy,
}: {
  roles: ReadonlyArray<RoleDefinition>;
  departments: ReadonlyArray<Department>;
  canManage: boolean;
  onCreatePolicy: (vals: ApprovalPolicyFormValues) => { ok: boolean; error?: string };
}): JSX.Element {
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  const approvalRoles = roles.filter((r) => r.isApprovalAuthority);

  const {
    register,
    watch,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ApprovalPolicyFormValues>({
    resolver: zodResolver(approvalPolicySchema),
    defaultValues: {
      policyName: '',
      actionCategory: 'Replacement vehicle assignment',
      mode: 'Single-stage',
      primaryApproverRoleId: approvalRoles[0]?.id ?? 'ROLE-OPS-MGR',
      secondaryApproverRoleId: 'ROLE-OWNER',
      applicableRegion: 'All Regions',
      applicableDepartmentId: 'all',
      thresholdAmountLabel: 'Standard dispatch recovery threshold',
      timeoutMinutes: 20,
      escalationRoleName: 'Organization Owner',
      disallowSelfApproval: true,
      cannotBypassSafetyRestrictions: true,
    },
  });

  const mode = watch('mode');

  const submitForm = (vals: ApprovalPolicyFormValues) => {
    setFeedback(null);
    const res = onCreatePolicy(vals);
    if (!res.ok) {
      setFeedback({ type: 'error', text: res.error ?? 'Policy blocked by guardrail.' });
      return;
    }
    setFeedback({ type: 'ok', text: `Created simulated approval policy "${vals.policyName}".` });
    reset();
  };

  return (
    <form onSubmit={handleSubmit(submitForm)} className="fv-card space-y-4 p-5 text-xs">
      <div className="flex items-center gap-2 border-b border-navy/10 pb-2.5">
        <ShieldCheck className="h-4 w-4 text-coral-deep" aria-hidden="true" />
        <strong className="font-display text-base font-semibold text-navy">
          Approval Policy Builder (Single &amp; Multi-Stage Guardrails)
        </strong>
      </div>

      {feedback ? (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`rounded-xl border px-3 py-2.5 font-semibold ${
            feedback.type === 'error'
              ? 'border-coral-deep/35 bg-coral-soft/25 text-coral-ink'
              : 'border-success/35 bg-success-soft text-success'
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label className="space-y-1 font-semibold text-navy">
          <span>Policy Name</span>
          <input
            type="text"
            aria-label="Approval policy name"
            disabled={!canManage}
            {...register('policyName')}
            className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy disabled:opacity-60"
          />
          {errors.policyName ? (
            <span className="block text-[11px] text-coral-deep">{errors.policyName.message}</span>
          ) : null}
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Action Category</span>
          <select
            aria-label="Approval action category"
            disabled={!canManage}
            {...register('actionCategory')}
            className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
          >
            {ACTION_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Approval Stage Mode</span>
          <select
            aria-label="Approval stage mode"
            disabled={!canManage}
            {...register('mode')}
            className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
          >
            <option value="Single-stage">Single-stage</option>
            <option value="Multi-stage">Multi-stage</option>
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Stage 1 Approver Role</span>
          <select
            aria-label="Primary approver role"
            disabled={!canManage}
            {...register('primaryApproverRoleId')}
            className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
          >
            {approvalRoles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </label>

        {mode === 'Multi-stage' ? (
          <label className="space-y-1 font-semibold text-navy">
            <span>Stage 2 Approver Role</span>
            <select
              aria-label="Secondary approver role"
              disabled={!canManage}
              {...register('secondaryApproverRoleId')}
              className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
            >
              {approvalRoles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </label>
        ) : null}

        <label className="space-y-1 font-semibold text-navy">
          <span>Applicable Department</span>
          <select
            disabled={!canManage}
            {...register('applicableDepartmentId')}
            className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
          >
            <option value="all">All Workspace Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Threshold / Condition Summary</span>
          <input
            type="text"
            disabled={!canManage}
            {...register('thresholdAmountLabel')}
            className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
          />
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Timeout (Minutes)</span>
          <input
            type="number"
            min={5}
            max={1440}
            disabled={!canManage}
            {...register('timeoutMinutes')}
            className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
          />
        </label>
      </div>

      <div className="space-y-2 rounded-xl border border-navy/10 bg-frost/60 p-3">
        <label className="flex items-center gap-2 font-semibold text-navy">
          <input
            type="checkbox"
            disabled={!canManage}
            {...register('disallowSelfApproval')}
            className="accent-coral"
          />
          Enforce separation of duties (prevent self-approval)
        </label>
        <label className="flex items-center gap-2 font-semibold text-navy">
          <input
            type="checkbox"
            disabled={!canManage}
            {...register('cannotBypassSafetyRestrictions')}
            className="accent-coral"
          />
          Disallow bypassing mandatory incident/safety approvals
        </label>
      </div>

      {canManage ? (
        <div className="flex justify-end">
          <button type="submit" className="btn-primary text-xs">
            Save Simulated Approval Policy
          </button>
        </div>
      ) : null}
    </form>
  );
}
