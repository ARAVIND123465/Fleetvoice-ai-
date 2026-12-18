import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, ShieldAlert } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { recoveryActionStepSchema, type RecoveryActionStepValues } from '@/schemas/recovery.schema';
import type { ApprovalRequest } from '@/types/approval.types';
import type { Incident } from '@/types/incident.types';
import type { RecoveryOption, RecoveryPlan } from '@/types/recovery.types';
import { RecoveryActionTimeline } from './RecoveryActionTimeline';
import { RecoveryOptionCard } from './RecoveryOptionCard';

interface RecoveryPlanBuilderProps {
  incident: Incident;
  options: ReadonlyArray<RecoveryOption>;
  plan: RecoveryPlan | undefined;
  approvals: ReadonlyArray<ApprovalRequest>;
  onSelectOption: (option: RecoveryOption) => void;
  onAddStep: (planId: string, values: RecoveryActionStepValues) => void;
  onRemoveStep: (planId: string, actionId: string) => void;
  onReorderStep: (planId: string, actionId: string, direction: 'up' | 'down') => void;
  onExecuteStep: (planId: string, actionId: string) => { ok: boolean; reason?: string };
}

export function RecoveryPlanBuilder({
  incident,
  options,
  plan,
  approvals,
  onSelectOption,
  onAddStep,
  onRemoveStep,
  onReorderStep,
  onExecuteStep,
}: RecoveryPlanBuilderProps): JSX.Element {
  const [executionError, setExecutionError] = useState<string | null>(null);
  const [executionSuccess, setExecutionSuccess] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<RecoveryActionStepValues>({
    resolver: zodResolver(recoveryActionStepSchema),
    defaultValues: {
      title: '',
      description: '',
      assignedOperator: incident.assignedOperator || 'Deepak K.',
      requiredApprovalId: '',
    },
  });

  const handleStepRun = (actionId: string) => {
    if (!plan) return;
    setExecutionError(null);
    setExecutionSuccess(null);
    const res = onExecuteStep(plan.id, actionId);
    if (!res.ok) {
      setExecutionError(res.reason ?? 'Step execution blocked by dependencies.');
    } else {
      setExecutionSuccess('Simulated recovery action completed (no external dispatch executed).');
    }
  };

  const inputClass =
    'mt-1 w-full rounded-xl border border-navy/15 bg-frost/60 px-3 py-1.5 text-xs text-navy outline-none focus-visible:border-coral';

  return (
    <div className="space-y-6 text-xs">
      <div>
        <h2 className="font-display text-xl font-semibold text-navy">
          Deterministic Simulated Recovery Options
        </h2>
        <p className="mt-1 text-navy-muted">
          Computed from workspace fleet and driver availability fixtures. Estimates are
          illustrative; no real roadside or vehicle dispatches occur.
        </p>
        <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {options.map((opt) => (
            <RecoveryOptionCard
              key={opt.id}
              option={opt}
              selected={plan?.selectedOptionId === opt.id}
              onSelect={onSelectOption}
            />
          ))}
        </div>
      </div>

      {plan ? (
        <div className="space-y-4 border-t border-navy/10 pt-5">
          <div className="fv-card flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <span className="font-mono text-[11px] font-bold text-navy-muted">
                {plan.id} · Incident {incident.id}
              </span>
              <h3 className="font-display text-lg font-semibold text-navy">{plan.objective}</h3>
              <p className="text-navy-muted">
                Expected Outcome: {plan.expectedOperationalOutcome} · Est. Duration:{' '}
                {plan.estimatedCompletionTime}
              </p>
            </div>
            <div className="font-mono font-semibold text-navy">
              Tools: {plan.requiredToolIds.length} · Steps: {plan.actions.length}
            </div>
          </div>

          {executionError ? (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-2xl border border-coral-deep/35 bg-coral-soft/60 px-4 py-3 font-semibold text-coral-ink"
            >
              <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{executionError}</span>
            </div>
          ) : null}

          {executionSuccess ? (
            <div
              role="status"
              className="rounded-2xl border border-success/25 bg-success-soft px-4 py-3 font-semibold text-success"
            >
              {executionSuccess}
            </div>
          ) : null}

          <RecoveryActionTimeline
            actions={plan.actions}
            onMove={(actId, dir) => onReorderStep(plan.id, actId, dir)}
            onRemove={(actId) => onRemoveStep(plan.id, actId)}
            onExecuteStep={handleStepRun}
          />

          <form
            onSubmit={handleSubmit((vals) => {
              onAddStep(plan.id, vals);
              reset();
            })}
            className="fv-card space-y-3 p-4"
            noValidate
          >
            <strong className="font-display text-base font-semibold text-navy">
              Add Recovery Action Step
            </strong>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="font-semibold text-navy">
                Step Title *
                <input
                  {...register('title')}
                  placeholder="Confirm standby vehicle arrival"
                  className={inputClass}
                />
                {errors.title ? (
                  <span className="text-[11px] text-coral-deep">{errors.title.message}</span>
                ) : null}
              </label>

              <label className="font-semibold text-navy">
                Assigned Operator *
                <input {...register('assignedOperator')} className={inputClass} />
              </label>

              <label className="font-semibold text-navy">
                Dependent Human Approval
                <select {...register('requiredApprovalId')} className={inputClass}>
                  <option value="">None (No extra approval gate)</option>
                  {approvals.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.id} · {a.title} ({a.status})
                    </option>
                  ))}
                </select>
              </label>

              <label className="font-semibold text-navy sm:col-span-3">
                Step Description *
                <input
                  {...register('description')}
                  placeholder="Instructions for operator or Voice AI tool..."
                  className={inputClass}
                />
                {errors.description ? (
                  <span className="text-[11px] text-coral-deep">{errors.description.message}</span>
                ) : null}
              </label>
            </div>
            <div className="flex justify-end">
              <button type="submit" className="btn-primary gap-1.5 text-xs">
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Append Recovery Step
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
