import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import type { ExecutionLog, NodeExecution } from '@/types/workflowExecution.types';
import { EmptyState } from '@/components/shared/EmptyState';

interface ExecutionTimelineProps {
  nodeExecutions: ReadonlyArray<NodeExecution>;
  logs: ReadonlyArray<ExecutionLog>;
  selectedNodeExecId: string | null;
  onSelectNodeExec: (id: string) => void;
}

export function ExecutionTimeline({
  nodeExecutions,
  logs,
  selectedNodeExecId,
  onSelectNodeExec,
}: ExecutionTimelineProps): JSX.Element {
  if (nodeExecutions.length === 0 && logs.length === 0) {
    return (
      <EmptyState
        title="No node execution trace logged"
        description="Run a manual simulation test to capture step-by-step inputs, outputs, and branch paths."
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <div className="space-y-2">
        <strong className="block text-[11px] uppercase tracking-wider text-powder">
          Executed Node Steps ({nodeExecutions.length})
        </strong>
        <ul className="max-h-56 space-y-1.5 overflow-y-auto pr-1 text-xs">
          {nodeExecutions.map((ne) => {
            const active = selectedNodeExecId === ne.id;
            return (
              <li key={ne.id}>
                <button
                  type="button"
                  onClick={() => onSelectNodeExec(ne.id)}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-colors ${
                    active
                      ? 'border-coral bg-surface/15 text-frost'
                      : 'border-frost/10 bg-surface/5 text-frost/85 hover:bg-surface/10'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 truncate font-semibold">
                    {ne.status === 'Completed' ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                    ) : ne.status === 'Failed' ? (
                      <XCircle className="h-3.5 w-3.5 text-coral" aria-hidden="true" />
                    ) : (
                      <Clock className="h-3.5 w-3.5 text-powder" aria-hidden="true" />
                    )}
                    {ne.nodeLabel}
                  </span>
                  <span className="font-mono text-[10px] text-powder">
                    {ne.status} · {ne.durationMs}ms
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="space-y-2">
        <strong className="block text-[11px] uppercase tracking-wider text-powder">
          Execution Console Logs ({logs.length})
        </strong>
        <ul className="max-h-56 space-y-1.5 overflow-y-auto pr-1 text-[11px]">
          {logs.map((log) => (
            <li
              key={log.id}
              className={`rounded-xl border p-2.5 ${
                log.level === 'error'
                  ? 'border-coral/35 bg-coral/15 text-coral'
                  : log.level === 'warning'
                    ? 'border-powder/25 bg-powder/10 text-powder'
                    : 'border-frost/10 bg-surface/5 text-frost/85'
              }`}
            >
              <div className="flex justify-between font-mono text-[10px]">
                <strong>{log.nodeLabel}</strong>
                <span>{log.timestamp}</span>
              </div>
              <p className="mt-0.5">{log.message}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
