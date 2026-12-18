import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, CheckCircle2, Save, ShieldCheck } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useParams } from 'react-router-dom';
import { OPERATIONAL_REGIONS } from '@/data/fleet.mock';
import { workflowSettingsSchema, type WorkflowSettingsValues } from '@/schemas/workflow.schema';
import { useWorkflowsStore } from '@/stores/workflows.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import type { WorkflowCategory } from '@/types/workflow.types';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';

const CATEGORIES: ReadonlyArray<WorkflowCategory> = [
  'Breakdown Recovery',
  'Shipment Delay',
  'Driver Check-In',
  'Warehouse Coordination',
  'Customer ETA',
  'Delivery Confirmation',
  'Cargo & Damage',
  'Compliance & Maintenance',
  'Approval & Escalation',
  'Custom',
];

const REGIONS = OPERATIONAL_REGIONS.filter(
  (r): r is Exclude<(typeof OPERATIONAL_REGIONS)[number], 'All Regions'> => r !== 'All Regions',
);

export default function WorkflowSettingsPage(): JSX.Element {
  const { workflowId } = useParams<{ workflowId: string }>();
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const allWorkflows = useWorkflowsStore((s) => s.workflows);
  const updateWorkflowSettings = useWorkflowsStore((s) => s.updateWorkflowSettings);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const workflow = allWorkflows.find(
    (w) => w.id === workflowId && w.workspaceId === activeWorkspace.id,
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<WorkflowSettingsValues>({
    resolver: zodResolver(workflowSettingsSchema),
    values: workflow
      ? {
          name: workflow.name,
          description: workflow.description,
          category: workflow.category,
          region: workflow.region,
          executionTimeoutSeconds: workflow.configuration.executionTimeoutSeconds,
          maxRetryAttempts: workflow.configuration.maxRetryAttempts,
          maxExecutionSteps: workflow.configuration.maxExecutionSteps,
          maxRunsPerHourDemo: workflow.configuration.maxRunsPerHourDemo,
          notifyOnFailure: workflow.configuration.notifyOnFailure,
          requireApprovalForSensitiveActions:
            workflow.configuration.requireApprovalForSensitiveActions,
        }
      : undefined,
  });

  if (!workflow) {
    return (
      <PageContainer>
        <EmptyState
          title="Workflow settings unavailable"
          description="Select an existing workflow from the Automation Studio directory."
          action={
            <Link to="/app/workflows" className="btn-primary text-xs">
              Back to Workflows
            </Link>
          }
        />
      </PageContainer>
    );
  }

  const onSubmit = (values: WorkflowSettingsValues) => {
    updateWorkflowSettings(workflow.id, values);
    setSavedNotice('Workflow configuration saved locally (Frontend simulation).');
  };

  return (
    <PageContainer className="max-w-[1100px] space-y-6">
      <PageHeader
        eyebrow={`${workflow.id} · v${workflow.currentVersionNumber} · Execution Guardrails`}
        title="Workflow Settings"
        description="Configure bounded simulation execution ceilings, error handling, and operational approval policies."
        badgeLabel={`${workflow.status} · Simulated`}
        badgeTone="powder"
        actions={
          <>
            <Link
              to={`/app/workflows/${workflow.id}`}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Overview
            </Link>
            <Link
              to={`/app/workflows/${workflow.id}/editor`}
              className="btn-primary inline-flex min-h-[36px] items-center text-xs"
            >
              Open Editor
            </Link>
          </>
        }
      />

      {savedNotice ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-success/30 bg-success/10 px-4 py-3 text-xs font-semibold text-success"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{savedNotice}</span>
        </div>
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} className="fv-card space-y-6 p-6 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy/10 pb-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-navy">
              General &amp; Bounded Execution Limits
            </h2>
            <p className="text-[11px] text-navy-muted">
              Safety caps ensure no infinite retries or unbounded graph execution in demo runs.
            </p>
          </div>
          {isDirty ? (
            <StatusBadge tone="coral">Unsaved setting changes</StatusBadge>
          ) : (
            <StatusBadge tone="powder">Settings synced</StatusBadge>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <label className="space-y-1 font-semibold text-navy">
            <span>Workflow Name</span>
            <input
              type="text"
              {...register('name')}
              className="w-full rounded-xl border border-navy/15 bg-frost/60 px-3 py-2 text-navy"
            />
            {errors.name ? (
              <span className="block text-[11px] text-coral-deep">{errors.name.message}</span>
            ) : null}
          </label>

          <label className="space-y-1 font-semibold text-navy">
            <span>Category</span>
            <select
              {...register('category')}
              className="w-full rounded-xl border border-navy/15 bg-frost/60 px-3 py-2 text-navy"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <label className="space-y-1 font-semibold text-navy md:col-span-2">
            <span>Operational Description</span>
            <textarea
              rows={2}
              {...register('description')}
              className="w-full rounded-xl border border-navy/15 bg-frost/60 px-3 py-2 text-navy"
            />
            {errors.description ? (
              <span className="block text-[11px] text-coral-deep">
                {errors.description.message}
              </span>
            ) : null}
          </label>

          <label className="space-y-1 font-semibold text-navy">
            <span>Primary Operational Region</span>
            <select
              {...register('region')}
              className="w-full rounded-xl border border-navy/15 bg-frost/60 px-3 py-2 text-navy"
            >
              {REGIONS.map((reg) => (
                <option key={reg} value={reg}>
                  {reg}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1 font-semibold text-navy">
            <span>Execution Timeout (10–600 seconds)</span>
            <input
              type="number"
              {...register('executionTimeoutSeconds')}
              className="w-full rounded-xl border border-navy/15 bg-frost/60 px-3 py-2 text-navy"
            />
            {errors.executionTimeoutSeconds ? (
              <span className="block text-[11px] text-coral-deep">
                {errors.executionTimeoutSeconds.message}
              </span>
            ) : null}
          </label>

          <label className="space-y-1 font-semibold text-navy">
            <span>Max Retry Attempts (0–5 bounded)</span>
            <input
              type="number"
              {...register('maxRetryAttempts')}
              className="w-full rounded-xl border border-navy/15 bg-frost/60 px-3 py-2 text-navy"
            />
            {errors.maxRetryAttempts ? (
              <span className="block text-[11px] text-coral-deep">
                {errors.maxRetryAttempts.message}
              </span>
            ) : null}
          </label>

          <label className="space-y-1 font-semibold text-navy">
            <span>Max Simulated Execution Steps (2–50)</span>
            <input
              type="number"
              {...register('maxExecutionSteps')}
              className="w-full rounded-xl border border-navy/15 bg-frost/60 px-3 py-2 text-navy"
            />
            {errors.maxExecutionSteps ? (
              <span className="block text-[11px] text-coral-deep">
                {errors.maxExecutionSteps.message}
              </span>
            ) : null}
          </label>

          <label className="space-y-1 font-semibold text-navy">
            <span>Simulated Demo Rate Limit (Runs / Hour)</span>
            <input
              type="number"
              {...register('maxRunsPerHourDemo')}
              className="w-full rounded-xl border border-navy/15 bg-frost/60 px-3 py-2 text-navy"
            />
            {errors.maxRunsPerHourDemo ? (
              <span className="block text-[11px] text-coral-deep">
                {errors.maxRunsPerHourDemo.message}
              </span>
            ) : null}
          </label>
        </div>

        <div className="grid grid-cols-1 gap-3 rounded-2xl border border-navy/10 bg-frost/60 p-4 sm:grid-cols-2">
          <label className="flex items-start gap-2.5 font-semibold text-navy">
            <input
              type="checkbox"
              {...register('notifyOnFailure')}
              className="mt-0.5 rounded border-navy/25"
            />
            <span>
              Notify Dispatcher on Failure
              <span className="mt-0.5 block font-normal text-navy-muted">
                Logs failure escalation alert in simulated execution console.
              </span>
            </span>
          </label>

          <label className="flex items-start gap-2.5 font-semibold text-navy">
            <input
              type="checkbox"
              {...register('requireApprovalForSensitiveActions')}
              className="mt-0.5 rounded border-navy/25"
            />
            <span>
              Require Human Approval for Sensitive Actions
              <span className="mt-0.5 block font-normal text-navy-muted">
                Enforces Approval Gate node before dispatch, replacement vehicles, or high-impact
                changes.
              </span>
            </span>
          </label>
        </div>

        <div className="rounded-2xl border border-navy/10 bg-frost/60 p-4">
          <p className="inline-flex items-center gap-1.5 font-semibold text-navy">
            <ShieldCheck className="h-3.5 w-3.5 text-coral-deep" aria-hidden="true" />
            Authorized Editing Roles ({workflow.workspaceId})
          </p>
          <p className="mt-1 text-[11px] text-navy-muted">
            Simulated RBAC restriction: {workflow.configuration.allowedRoles.join(', ')}.
          </p>
        </div>

        <div className="flex justify-end gap-2">
          <button type="submit" className="btn-primary inline-flex items-center gap-1.5 text-xs">
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            Save Workflow Settings
          </button>
        </div>
      </form>
    </PageContainer>
  );
}
