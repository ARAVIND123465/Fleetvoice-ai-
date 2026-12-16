import type { ToolExecution } from '@/types/agentTool.types';
import { ToolExecutionInspector } from './ToolExecutionInspector';

interface ToolExecutionTimelineProps {
  executions: ReadonlyArray<ToolExecution>;
  onResolveApproval?: (executionId: string, decision: 'Approved' | 'Rejected') => void;
}

export function ToolExecutionTimeline({
  executions,
  onResolveApproval,
}: ToolExecutionTimelineProps): JSX.Element {
  if (executions.length === 0) {
    return (
      <div className="rounded-xl border border-frost/15 bg-surface/5 p-5 text-center text-xs text-powder">
        No simulated tool executions triggered yet.
      </div>
    );
  }

  return (
    <div className="space-y-2.5" aria-label="Tool execution inspector timeline">
      {executions.map((te) => (
        <ToolExecutionInspector key={te.id} execution={te} onResolveApproval={onResolveApproval} />
      ))}
    </div>
  );
}
