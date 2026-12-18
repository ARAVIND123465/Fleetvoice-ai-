import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Plus } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { OPERATIONAL_REGIONS } from '@/data/fleet.mock';
import { WORKFLOW_TEMPLATES } from '@/data/workflowTemplates.mock';
import { createWorkflowSchema, type CreateWorkflowValues } from '@/schemas/workflow.schema';
import { useAuthStore } from '@/stores/auth.store';
import { useWorkflowsStore } from '@/stores/workflows.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';

export default function CreateWorkflowPage(): JSX.Element {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const actorName = useAuthStore((s) => s.user.fullName);
  const createWorkflowFromTemplate = useWorkflowsStore((s) => s.createWorkflowFromTemplate);

  const preselectedTemplateId = searchParams.get('template') ?? WORKFLOW_TEMPLATES[0].id;
  const matchedTemplate =
    WORKFLOW_TEMPLATES.find((t) => t.id === preselectedTemplateId) ?? WORKFLOW_TEMPLATES[0];

  const {
    register,
    watch,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateWorkflowValues>({
    resolver: zodResolver(createWorkflowSchema),
    defaultValues: {
      name: `${matchedTemplate.name} Draft`,
      description: matchedTemplate.description,
      category: matchedTemplate.category,
      region: 'Tamil Nadu',
      templateId: matchedTemplate.id,
    },
  });

  const pickedTemplateId = watch('templateId');
  const activeTpl = WORKFLOW_TEMPLATES.find((t) => t.id === pickedTemplateId) ?? matchedTemplate;

  const inputClass =
    'mt-1 w-full rounded-xl border border-navy/15 bg-frost/60 px-3 py-2 text-xs text-navy outline-none focus-visible:border-coral';

  return (
    <PageContainer className="max-w-[1040px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Workflow Intake`}
        title="Create Simulated Automation Workflow"
        description="Start from a logistics orchestration blueprint or blank canvas. Original templates remain unmodified."
        badgeLabel="Frontend Simulation Draft"
        badgeTone="powder"
        actions={
          <Link
            to="/app/workflows"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All Workflows
          </Link>
        }
      />

      <form
        onSubmit={handleSubmit((vals) => {
          const created = createWorkflowFromTemplate(activeWorkspace.id, vals, actorName);
          navigate(`/app/workflows/${created.id}/editor`);
        })}
        className="fv-card space-y-4 p-5 text-xs"
        noValidate
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="font-semibold text-navy sm:col-span-2">
            Workflow Blueprint Template *
            <select
              {...register('templateId')}
              onChange={(e) => {
                const tpl = WORKFLOW_TEMPLATES.find((t) => t.id === e.target.value);
                setValue('templateId', e.target.value);
                if (tpl) {
                  setValue('name', `${tpl.name} Draft`);
                  setValue('description', tpl.description);
                  setValue('category', tpl.category);
                }
              }}
              className={inputClass}
            >
              {WORKFLOW_TEMPLATES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.nodes.length} nodes · {t.triggerType})
                </option>
              ))}
            </select>
          </label>

          <label className="font-semibold text-navy sm:col-span-2">
            Workflow Name *
            <input {...register('name')} className={inputClass} />
            {errors.name ? (
              <span className="mt-1 block text-[11px] text-coral-deep">{errors.name.message}</span>
            ) : null}
          </label>

          <label className="font-semibold text-navy sm:col-span-2">
            Operational Description *
            <textarea rows={3} {...register('description')} className={inputClass} />
            {errors.description ? (
              <span className="mt-1 block text-[11px] text-coral-deep">
                {errors.description.message}
              </span>
            ) : null}
          </label>

          <label className="font-semibold text-navy">
            Workflow Category *
            <select {...register('category')} className={inputClass}>
              {[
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
              ].map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </label>

          <label className="font-semibold text-navy">
            Operational Region *
            <select {...register('region')} className={inputClass}>
              {OPERATIONAL_REGIONS.filter((r) => r !== 'All Regions').map((reg) => (
                <option key={reg} value={reg}>
                  {reg}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="rounded-xl border border-navy/10 bg-frost/60 p-3 text-navy-muted">
          <strong className="text-navy">Selected Template Summary:</strong>{' '}
          {activeTpl.expectedOperationalOutcome} · Nodes: {activeTpl.requiredNodes.join(' → ')}
        </div>

        <div className="flex justify-end gap-2">
          <Link
            to="/app/workflows"
            className="rounded-xl border border-navy/15 bg-surface px-4 py-2 font-semibold text-navy"
          >
            Cancel
          </Link>
          <button type="submit" className="btn-primary gap-1.5 text-xs">
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Create Draft &amp; Open Visual Editor
          </button>
        </div>
      </form>
    </PageContainer>
  );
}
