import { ArrowLeft, Edit3, History, Play, Settings } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useWorkflowHistory } from '@/hooks/useWorkflowHistory';
import { validateWorkflowGraph } from '@/services/workflowValidation.service';
import { useWorkflowExecutionStore } from '@/stores/workflowExecution.store';
import { useWorkflowsStore } from '@/stores/workflows.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { WorkflowValidationPanel } from '@/components/workflows/validation/WorkflowValidationPanel';

export default function WorkflowDetailPage(): JSX.Element {
  const { workflowId } = useParams<{ workflowId: string }>();
  const navigate = useNavigate();
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const allWorkflows = useWorkflowsStore((s) => s.workflows);
  const startWorkflowTestRun = useWorkflowExecutionStore((s) => s.startWorkflowTestRun);
  const executions = useWorkflowHistory(workflowId);

  const workflow = allWorkflows.find(
    (w) => w.id === workflowId && w.workspaceId === activeWorkspace.id,
  );

  if (!workflow) {
    return (
      <PageContainer>
        <EmptyState
          title="Simulated workflow not found"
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

  const validation = validateWorkflowGraph({
    workflow,
    nodes: workflow.nodes,
    edges: workflow.edges,
  });

  return (
    <PageContainer className="max-w-[1360px] space-y-6">
      <PageHeader
        eyebrow={`${workflow.id} · ${workflow.category} · v${workflow.currentVersionNumber}`}
        title={workflow.name}
        description={workflow.description}
        badgeLabel={`${workflow.status} · Simulated`}
        badgeTone={workflow.status === 'Published' ? 'success' : 'powder'}
        actions={
          <>
            <Link
              to="/app/workflows"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              All Workflows
            </Link>
            <Link
              to={`/app/workflows/${workflow.id}/versions`}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <History className="h-3.5 w-3.5" aria-hidden="true" />
              Versions ({workflow.versions.length})
            </Link>
            <Link
              to={`/app/workflows/${workflow.id}/settings`}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <Settings className="h-3.5 w-3.5" aria-hidden="true" />
              Settings
            </Link>
            <button
              type="button"
              onClick={() => {
                const run = startWorkflowTestRun({
                  workflow,
                  triggerPayloadJson: workflow.trigger.samplePayloadJson,
                  isolatedTestRun: true,
                });
                navigate(`/app/workflows/executions/${run.id}`);
              }}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-powder-soft px-3 text-xs font-bold text-navy hover:bg-powder"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              Test Workflow
            </button>
            <Link
              to={`/app/workflows/${workflow.id}/editor`}
              className="btn-primary inline-flex min-h-[36px] items-center gap-1.5 text-xs"
            >
              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
              Open Visual Editor
            </Link>
          </>
        }
      />

      <WorkflowValidationPanel
        validation={validation}
        onSelectNode={() => navigate(`/app/workflows/${workflow.id}/editor`)}
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="fv-card space-y-3 p-5 text-xs">
          <h2 className="font-display text-lg font-semibold text-navy">
            Workflow Metadata &amp; Safeguards
          </h2>
          <dl className="grid grid-cols-2 gap-3 rounded-xl border border-navy/10 bg-frost/60 p-3.5">
            <div>
              <dt className="text-navy-muted">Trigger Type</dt>
              <dd className="font-semibold text-navy">{workflow.trigger.type}</dd>
            </div>
            <div>
              <dt className="text-navy-muted">Voice Agent</dt>
              <dd className="font-semibold text-navy">
                {workflow.associatedVoiceAgentName ?? 'Unassigned'}
              </dd>
            </div>
            <div>
              <dt className="text-navy-muted">Nodes / Connections</dt>
              <dd className="font-mono font-bold text-navy">
                {workflow.nodes.length} nodes / {workflow.edges.length} edges
              </dd>
            </div>
            <div>
              <dt className="text-navy-muted">Mandatory Approvals</dt>
              <dd className="font-semibold text-navy">
                {workflow.configuration.requireApprovalForSensitiveActions
                  ? 'Enforced (Cannot Bypass)'
                  : 'Standard'}
              </dd>
            </div>
          </dl>

          <div>
            <strong className="mb-1 block text-navy">Sample Trigger Payload (Simulated)</strong>
            <pre className="overflow-x-auto rounded-xl bg-navy p-3 font-mono text-[11px] text-frost">
              {workflow.trigger.samplePayloadJson}
            </pre>
          </div>
        </div>

        <div className="fv-card space-y-3 p-5 text-xs">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-navy">
              Recent Executions ({executions.length})
            </h2>
            <Link
              to={`/app/workflows/${workflow.id}/executions`}
              className="font-semibold text-powder-deep hover:underline"
            >
              View All History →
            </Link>
          </div>
          {executions.length === 0 ? (
            <p className="text-navy-muted">No simulated execution logs recorded yet.</p>
          ) : (
            <ul className="space-y-2">
              {executions.slice(0, 5).map((ex) => (
                <li
                  key={ex.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-navy/10 bg-frost/60 p-3"
                >
                  <div>
                    <Link
                      to={`/app/workflows/executions/${ex.id}`}
                      className="font-mono font-bold text-navy hover:underline"
                    >
                      {ex.id} (v{ex.workflowVersion})
                    </Link>
                    <p className="text-[11px] text-navy-muted">
                      {ex.startTime} · {ex.executedNodeCount} nodes ({ex.durationMs}ms)
                    </p>
                  </div>
                  <StatusBadge
                    tone={
                      ex.status === 'Completed'
                        ? 'success'
                        : ex.status === 'Failed' || ex.status === 'Awaiting approval'
                          ? 'coral'
                          : 'powder'
                    }
                  >
                    {ex.status}
                  </StatusBadge>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </PageContainer>
  );
}
