import { useMemo, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { WORKFLOW_TEMPLATES } from '@/data/workflowTemplates.mock';
import { useAuthStore } from '@/stores/auth.store';
import { useWorkflowsStore } from '@/stores/workflows.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import type { WorkflowCategory, WorkflowTemplate } from '@/types/workflow.types';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { WorkflowTemplateCard } from '@/components/workflows/templates/WorkflowTemplateCard';

export default function WorkflowTemplatesPage(): JSX.Element {
  const navigate = useNavigate();
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const actorName = useAuthStore((s) => s.user.fullName);
  const createWorkflowFromTemplate = useWorkflowsStore((s) => s.createWorkflowFromTemplate);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | WorkflowCategory>('All');
  const [previewTarget, setPreviewTarget] = useState<WorkflowTemplate | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return WORKFLOW_TEMPLATES.filter((t) => {
      if (categoryFilter !== 'All' && t.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.triggerType.toLowerCase().includes(q)
      );
    });
  }, [search, categoryFilter]);

  const cloneTemplate = (tpl: WorkflowTemplate) => {
    const created = createWorkflowFromTemplate(
      activeWorkspace.id,
      {
        name: `${tpl.name} (${activeWorkspace.workspaceName})`,
        description: tpl.description,
        category: tpl.category,
        region: 'Tamil Nadu',
        templateId: tpl.id,
      },
      actorName,
    );
    navigate(`/app/workflows/${created.id}/editor`);
  };

  return (
    <PageContainer className="max-w-[1360px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Template Marketplace`}
        title="Workflow Template Library"
        description="Explore 16 logistics workflow templates spanning breakdown recovery, daily check-ins, dock waiting, delivery POD confirmation, and custom automation."
        badgeLabel="Immutable Blueprints"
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

      <div className="fv-card flex flex-wrap gap-2.5 p-4 text-xs">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search workflow templates"
          placeholder="Search templates, trigger types, outcomes..."
          className="min-h-[36px] min-w-[240px] flex-1 rounded-xl border border-navy/15 bg-frost/60 px-3 text-navy outline-none focus-visible:border-coral"
        />
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as 'All' | WorkflowCategory)}
          aria-label="Filter templates by category"
          className="min-h-[36px] rounded-xl border border-navy/15 bg-frost/60 px-3 font-semibold text-navy"
        >
          <option value="All">All Categories ({WORKFLOW_TEMPLATES.length})</option>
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
          ].map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((tpl) => (
          <WorkflowTemplateCard
            key={tpl.id}
            template={tpl}
            onPreview={setPreviewTarget}
            onUseTemplate={cloneTemplate}
          />
        ))}
      </div>

      <Dialog open={Boolean(previewTarget)} onOpenChange={(o) => !o && setPreviewTarget(null)}>
        <DialogContent className="max-w-[540px]">
          {previewTarget ? (
            <div className="space-y-4 text-xs">
              <DialogTitle>{previewTarget.name}</DialogTitle>
              <DialogDescription>{previewTarget.description}</DialogDescription>

              <div className="space-y-2 rounded-2xl border border-navy/10 bg-frost/70 p-4">
                <div>
                  <strong className="text-navy">Entry Trigger:</strong> {previewTarget.triggerType}
                </div>
                <div>
                  <strong className="text-navy">
                    Included Node Sequence ({previewTarget.nodes.length}):
                  </strong>
                  <ol className="mt-1 list-decimal space-y-0.5 pl-4 text-navy-muted">
                    {previewTarget.nodes.map((n) => (
                      <li key={n.id}>
                        <strong className="text-navy">{n.data.label}</strong> ({n.data.category})
                      </li>
                    ))}
                  </ol>
                </div>
                <div>
                  <strong className="text-navy">Expected Operational Outcome:</strong>{' '}
                  {previewTarget.expectedOperationalOutcome}
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewTarget(null)}
                  className="rounded-xl border border-navy/15 px-3 py-1.5 font-semibold text-navy"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => cloneTemplate(previewTarget)}
                  className="btn-primary text-xs"
                >
                  Clone Into Editable Draft
                </button>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}
