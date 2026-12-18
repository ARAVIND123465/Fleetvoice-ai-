import { ArrowLeft, ChevronLeft, ChevronRight, Edit3, FlaskConical, Play } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth.store';
import { useWorkflowExecutionStore } from '@/stores/workflowExecution.store';
import { useWorkflowsStore } from '@/stores/workflows.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { ExecutionDebugPanel } from '@/components/workflows/execution/ExecutionDebugPanel';

export default function ExecutionDetailPage(): JSX.Element {
  const { executionId } = useParams<{ executionId: string }>();
  const navigate = useNavigate();
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const actorName = useAuthStore((s) => s.user.fullName);
  const allWorkflows = useWorkflowsStore((s) => s.workflows);
  const allExecutions = useWorkflowExecutionStore((s) => s.executions);
  const startWorkflowTestRun = useWorkflowExecutionStore((s) => s.startWorkflowTestRun);
  const resolvePausedApprovalExecution = useWorkflowExecutionStore(
    (s) => s.resolvePausedApprovalExecution,
  );
  const retryExecution = useWorkflowExecutionStore((s) => s.retryExecution);
  const cancelExecution = useWorkflowExecutionStore((s) => s.cancelExecution);

  const wsExecutions = allExecutions.filter((e) => e.workspaceId === activeWorkspace.id);
  const currentIdx = wsExecutions.findIndex((e) => e.id === executionId);
  const execution = currentIdx >= 0 ? wsExecutions[currentIdx] : undefined;

  if (!execution) {
    return (
      <PageContainer>
        <EmptyState
          title="Simulated execution not found"
          description="Select an execution record from the Automation Studio execution history."
          action={
            <Link to="/app/workflows/executions" className="btn-primary text-xs">
              Back to Execution History
            </Link>
          }
        />
      </PageContainer>
    );
  }

  const workflow = allWorkflows.find(
    (w) => w.id === execution.workflowId && w.workspaceId === activeWorkspace.id,
  );

  const prevExec = currentIdx > 0 ? wsExecutions[currentIdx - 1] : null;
  const nextExec = currentIdx < wsExecutions.length - 1 ? wsExecutions[currentIdx + 1] : null;

  return (
    <PageContainer className="max-w-[1440px] space-y-6">
      <PageHeader
        eyebrow={`${execution.id} · ${execution.workflowId} v${execution.workflowVersion} · ${execution.triggerType}`}
        title={`Execution Trace — ${execution.workflowName}`}
        description={execution.simulationOutcomeNote}
        badgeLabel={`${execution.status} · Simulated`}
        badgeTone={
          execution.status === 'Completed'
            ? 'success'
            : execution.status === 'Failed' || execution.status === 'Awaiting approval'
              ? 'coral'
              : 'powder'
        }
        actions={
          <>
            <Link
              to="/app/workflows/executions"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              All Executions
            </Link>
            {prevExec ? (
              <Link
                to={`/app/workflows/executions/${prevExec.id}`}
                aria-label="Newer execution"
                className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-navy/15 bg-surface px-2.5 text-xs font-semibold text-navy hover:bg-powder-soft"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Newer
              </Link>
            ) : null}
            {nextExec ? (
              <Link
                to={`/app/workflows/executions/${nextExec.id}`}
                aria-label="Older execution"
                className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-navy/15 bg-surface px-2.5 text-xs font-semibold text-navy hover:bg-powder-soft"
              >
                Older
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            ) : null}
            {workflow ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    const replay = startWorkflowTestRun({
                      workflow,
                      triggerPayloadJson: execution.triggerPayloadJson,
                      isolatedTestRun: true,
                    });
                    navigate(`/app/workflows/executions/${replay.id}`);
                  }}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-powder-soft px-3 text-xs font-bold text-navy hover:bg-powder"
                >
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  Replay Simulation
                </button>
                <Link
                  to={`/app/workflows/${workflow.id}/editor`}
                  className="btn-primary inline-flex min-h-[36px] items-center gap-1.5 text-xs"
                >
                  <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                  Open in Editor
                </Link>
              </>
            ) : null}
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="fv-card space-y-2 p-4 text-xs">
          <h2 className="font-display text-base font-semibold text-navy">Run Metadata</h2>
          <dl className="grid grid-cols-2 gap-y-2 text-[11px]">
            <dt className="text-navy-muted">Start Time</dt>
            <dd className="font-mono text-navy">{execution.startTime}</dd>
            <dt className="text-navy-muted">End Time</dt>
            <dd className="font-mono text-navy">{execution.endTime ?? 'Running / Paused'}</dd>
            <dt className="text-navy-muted">Duration</dt>
            <dd className="font-mono font-semibold text-navy">{execution.durationMs}ms</dd>
            <dt className="text-navy-muted">Execution Mode</dt>
            <dd>
              {execution.isolatedTestRun ? (
                <StatusBadge tone="powder">
                  <span className="inline-flex items-center gap-1">
                    <FlaskConical className="h-3 w-3" aria-hidden="true" />
                    Isolated Test Run
                  </span>
                </StatusBadge>
              ) : (
                <StatusBadge tone="powder">Production Preview</StatusBadge>
              )}
            </dd>
            <dt className="text-navy-muted">Approval Gate</dt>
            <dd>
              <StatusBadge
                tone={
                  execution.approvalStatus === 'Approved'
                    ? 'success'
                    : execution.approvalStatus === 'Pending' ||
                        execution.approvalStatus === 'Rejected'
                      ? 'coral'
                      : 'powder'
                }
              >
                {execution.approvalStatus}
              </StatusBadge>
            </dd>
          </dl>

          {execution.linkedIncidentId ||
          execution.linkedShipmentId ||
          execution.linkedApprovalId ? (
            <div className="flex flex-wrap gap-2 border-t border-navy/10 pt-2">
              {execution.linkedIncidentId ? (
                <Link
                  to={`/app/incidents/${execution.linkedIncidentId}`}
                  className="rounded-lg bg-frost px-2.5 py-1 text-[11px] font-semibold text-navy hover:bg-powder-soft"
                >
                  Incident: {execution.linkedIncidentId}
                </Link>
              ) : null}
              {execution.linkedShipmentId ? (
                <Link
                  to={`/app/shipments/${execution.linkedShipmentId}`}
                  className="rounded-lg bg-frost px-2.5 py-1 text-[11px] font-semibold text-navy hover:bg-powder-soft"
                >
                  Shipment: {execution.linkedShipmentId}
                </Link>
              ) : null}
              {execution.linkedApprovalId ? (
                <Link
                  to={`/app/approvals/${execution.linkedApprovalId}`}
                  className="rounded-lg bg-coral-soft px-2.5 py-1 text-[11px] font-semibold text-coral-deep"
                >
                  Approval: {execution.linkedApprovalId}
                </Link>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="fv-card space-y-2 p-4 text-xs lg:col-span-2">
          <h2 className="font-display text-base font-semibold text-navy">
            Sanitized Trigger Payload (Simulated)
          </h2>
          <pre className="max-h-40 overflow-auto rounded-xl border border-navy/10 bg-frost/70 p-3 font-mono text-[11px] text-navy">
            {execution.triggerPayloadJson}
          </pre>
        </div>
      </div>

      <ExecutionDebugPanel
        execution={execution}
        open={true}
        onToggleOpen={() => {}}
        onResolveApprovalGate={(decision) => {
          if (!workflow) return;
          resolvePausedApprovalExecution({
            executionId: execution.id,
            workflow,
            decision,
            actorName,
          });
        }}
        onRetryExecution={() => {
          if (!workflow) return;
          retryExecution(execution.id, workflow);
        }}
        onCancelExecution={() => cancelExecution(execution.id)}
      />
    </PageContainer>
  );
}
