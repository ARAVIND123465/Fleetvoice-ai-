import type { NodeExecution } from '@/types/workflowExecution.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface NodeExecutionInspectorProps {
  execution: NodeExecution | undefined;
}

export function NodeExecutionInspector({ execution }: NodeExecutionInspectorProps): JSX.Element {
  if (!execution) {
    return (
      <div className="rounded-xl border border-frost/10 bg-surface/5 p-4 text-xs text-powder">
        Select an executed node step to inspect sanitized input/output JSON, duration, and attempts.
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-xl border border-frost/15 bg-surface/5 p-4 text-xs text-frost">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <strong className="font-semibold text-frost">{execution.nodeLabel}</strong>
          <span className="ml-2 font-mono text-[11px] text-powder">
            Attempt #{execution.attempt} · {execution.durationMs}ms · Started {execution.startedAt}
          </span>
        </div>
        <StatusBadge
          tone={
            execution.status === 'Completed'
              ? 'success'
              : execution.status === 'Failed' || execution.status === 'Awaiting approval'
                ? 'coral'
                : 'powder'
          }
        >
          {execution.status}
        </StatusBadge>
      </div>

      {execution.errorMessage ? (
        <div className="rounded-lg border border-coral/35 bg-coral/15 p-2.5 font-semibold text-coral">
          {execution.errorMessage}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div>
          <span className="mb-1 block text-[10px] font-bold uppercase text-powder">
            Sanitized Input Payload
          </span>
          <pre className="max-h-36 overflow-auto rounded-lg border border-frost/10 bg-navy-mid p-2.5 font-mono text-[11px] text-frost/90">
            {execution.inputJson}
          </pre>
        </div>
        <div>
          <span className="mb-1 block text-[10px] font-bold uppercase text-powder">
            Simulated Output Result
          </span>
          <pre className="max-h-36 overflow-auto rounded-lg border border-frost/10 bg-navy-mid p-2.5 font-mono text-[11px] text-frost/90">
            {execution.outputJson}
          </pre>
        </div>
      </div>
    </div>
  );
}
