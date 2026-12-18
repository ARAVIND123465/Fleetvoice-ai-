import { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Play,
  RefreshCw,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import type { WorkflowExecution } from '@/types/workflowExecution.types';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { ExecutionTimeline } from './ExecutionTimeline';
import { NodeExecutionInspector } from './NodeExecutionInspector';

interface ExecutionDebugPanelProps {
  execution: WorkflowExecution | null;
  open: boolean;
  onToggleOpen: () => void;
  onResolveApprovalGate: (decision: 'Approved' | 'Rejected' | 'Expired') => void;
  onRetryExecution: () => void;
  onCancelExecution: () => void;
}

export function ExecutionDebugPanel({
  execution,
  open,
  onToggleOpen,
  onResolveApprovalGate,
  onRetryExecution,
  onCancelExecution,
}: ExecutionDebugPanelProps): JSX.Element {
  const [selectedNodeExecId, setSelectedNodeExecId] = useState<string | null>(null);

  const inspectedNode =
    execution?.nodeExecutions.find((ne) => ne.id === selectedNodeExecId) ??
    execution?.nodeExecutions[0];

  return (
    <section
      aria-label="Workflow execution debugger"
      className="dark-surface rounded-card border border-navy bg-navy text-frost shadow-lg"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <Play className="h-3.5 w-3.5 text-coral" aria-hidden="true" />
          <strong className="font-display text-sm font-semibold text-frost">
            Execution &amp; Debugging Workspace (Simulated)
          </strong>
          {execution ? (
            <>
              <StatusBadge
                tone={
                  execution.status === 'Completed'
                    ? 'success'
                    : execution.status === 'Failed' || execution.status === 'Awaiting approval'
                      ? 'coral'
                      : 'powder'
                }
              >
                {execution.id} · {execution.status}
              </StatusBadge>
              <span className="text-[11px] text-powder">{execution.simulationOutcomeNote}</span>
            </>
          ) : (
            <span className="text-[11px] text-powder">
              Click Test Run to inspect execution logs
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {execution?.status === 'Awaiting approval' ? (
            <>
              <button
                type="button"
                onClick={() => onResolveApprovalGate('Approved')}
                className="inline-flex h-7 items-center gap-1 rounded-lg bg-success px-2.5 text-[11px] font-bold text-frost"
              >
                <Check className="h-3 w-3" aria-hidden="true" />
                Approve Gate
              </button>
              <button
                type="button"
                onClick={() => onResolveApprovalGate('Rejected')}
                className="inline-flex h-7 items-center gap-1 rounded-lg bg-coral-deep px-2.5 text-[11px] font-bold text-frost"
              >
                <X className="h-3 w-3" aria-hidden="true" />
                Reject Gate
              </button>
              <button
                type="button"
                onClick={() => onResolveApprovalGate('Expired')}
                className="inline-flex h-7 items-center gap-1 rounded-lg border border-frost/20 px-2.5 text-[11px] font-semibold text-frost"
              >
                <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                Simulate Timeout
              </button>
              <button
                type="button"
                onClick={onCancelExecution}
                className="inline-flex h-7 items-center gap-1 rounded-lg border border-frost/20 px-2.5 text-[11px] font-semibold text-frost"
              >
                <XCircle className="h-3 w-3" aria-hidden="true" />
                Cancel Run
              </button>
            </>
          ) : null}

          {execution?.status === 'Failed' ? (
            <button
              type="button"
              onClick={onRetryExecution}
              className="inline-flex h-7 items-center gap-1 rounded-lg bg-coral px-2.5 text-[11px] font-bold text-navy"
            >
              <RefreshCw className="h-3 w-3" aria-hidden="true" />
              Retry Run
            </button>
          ) : null}

          <button
            type="button"
            onClick={onToggleOpen}
            aria-expanded={open}
            aria-label="Toggle debugging panel"
            className="grid h-7 w-7 place-items-center rounded-lg border border-frost/15 bg-surface/10 text-frost"
          >
            {open ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {open && execution ? (
        <div className="space-y-4 border-t border-frost/10 p-4">
          <ExecutionTimeline
            nodeExecutions={execution.nodeExecutions}
            logs={execution.logs}
            selectedNodeExecId={inspectedNode?.id ?? null}
            onSelectNodeExec={setSelectedNodeExecId}
          />
          <NodeExecutionInspector execution={inspectedNode} />
        </div>
      ) : null}
    </section>
  );
}
