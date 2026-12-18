import { Workflow } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useWorkflowExecutionStore } from '@/stores/workflowExecution.store';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function WorkflowAuditInspector({ workspaceId }: { workspaceId: string }): JSX.Element {
  const executions = useWorkflowExecutionStore((s) => s.executions);
  const wsExecutions = executions.filter((ex) => ex.workspaceId === workspaceId);

  return (
    <div className="space-y-4 text-xs">
      <div className="rounded-2xl border border-powder-deep/35 bg-powder-soft/30 p-4 text-navy">
        <strong>Shared Workflow Execution Inspector:</strong> Reuses existing Workflow Execution
        records rather than creating conflicting logs. Direct links navigate straight to the visual
        Workflow Builder and step debugger.
      </div>

      {wsExecutions.map((ex) => {
        const retryTotal = ex.nodeExecutions.reduce(
          (sum, n) => sum + Math.max(0, n.attempt - 1),
          0,
        );
        return (
          <article key={ex.id} className="fv-card space-y-2.5 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy/10 pb-2">
              <div className="flex items-center gap-2">
                <Workflow className="h-4 w-4 text-coral-deep" aria-hidden="true" />
                <strong className="font-display text-sm font-semibold text-navy">
                  {ex.workflowName} (v{ex.workflowVersion}) · {ex.id}
                </strong>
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
            </div>

            <div className="grid grid-cols-2 gap-2 rounded-xl border border-navy/10 bg-frost/60 p-3 text-[11px] sm:grid-cols-5">
              <div>
                <span className="text-navy-muted">Trigger Source</span>
                <strong className="block text-navy">{ex.triggerType}</strong>
              </div>
              <div>
                <span className="text-navy-muted">Executed / Failed Nodes</span>
                <strong className="block font-mono text-navy">
                  {ex.executedNodeCount} ok · {ex.failedNodeCount} fail
                </strong>
              </div>
              <div>
                <span className="text-navy-muted">Retry Attempts</span>
                <strong className="block font-mono text-navy">{retryTotal}</strong>
              </div>
              <div>
                <span className="text-navy-muted">Approval Step</span>
                <strong className="block text-navy">
                  {ex.approvalStatus} {ex.linkedApprovalId ? `(${ex.linkedApprovalId})` : ''}
                </strong>
              </div>
              <div>
                <span className="text-navy-muted">Related Record</span>
                <strong className="block font-mono text-navy">
                  {ex.linkedIncidentId ?? ex.linkedShipmentId ?? 'Sandbox Run'}
                </strong>
              </div>
            </div>

            <p className="text-navy-muted">{ex.simulationOutcomeNote}</p>

            <div className="flex flex-wrap justify-between gap-2 pt-1">
              <Link
                to={`/app/workflows/${ex.workflowId}`}
                className="font-semibold text-navy hover:underline"
              >
                Open Workflow {ex.workflowId} →
              </Link>
              <Link
                to={`/app/workflows/executions/${ex.id}`}
                className="font-semibold text-coral-deep hover:underline"
              >
                Open Execution Trace {ex.id} →
              </Link>
            </div>
          </article>
        );
      })}
    </div>
  );
}
