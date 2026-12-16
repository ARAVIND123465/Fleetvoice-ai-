import { useState } from 'react';
import { Check, ChevronDown, X } from 'lucide-react';
import type { ToolExecution, ToolExecutionStatus } from '@/types/agentTool.types';
import { StatusBadge, type StatusTone } from '@/components/shared/StatusBadge';
import { cn } from '@/lib/utils';

const STATUS_TONE: Readonly<Record<ToolExecutionStatus, StatusTone>> = {
  Proposed: 'powder',
  'Awaiting approval': 'coral',
  Executing: 'powder',
  Succeeded: 'success',
  Failed: 'coral',
  Rejected: 'coral',
};

interface ToolExecutionInspectorProps {
  execution: ToolExecution;
  onResolveApproval?: (executionId: string, decision: 'Approved' | 'Rejected') => void;
}

export function ToolExecutionInspector({
  execution,
  onResolveApproval,
}: ToolExecutionInspectorProps): JSX.Element {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="rounded-xl border border-frost/15 bg-surface/5 p-3 text-xs text-frost">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-1.5">
            <code className="rounded bg-surface/15 px-1.5 py-0.5 font-mono text-[11px] font-bold text-frost">
              {execution.toolName}
            </code>
            <StatusBadge tone={STATUS_TONE[execution.status]}>{execution.status}</StatusBadge>
            {execution.requiresApproval ? (
              <span className="rounded bg-coral/20 px-1.5 py-0.5 text-[10px] font-bold text-coral">
                Approval Req
              </span>
            ) : null}
          </div>
          <p className="mt-1.5 text-[11px] text-powder">{execution.operationalSummary}</p>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          className="inline-flex items-center gap-1 rounded-lg border border-frost/15 px-2 py-1 text-[10px] font-semibold text-powder hover:text-frost"
        >
          <span>JSON</span>
          <ChevronDown
            className={cn('h-3 w-3 transition-transform', expanded && 'rotate-180')}
            aria-hidden="true"
          />
        </button>
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10px] text-powder/80">
        <span>
          Entity: {execution.relatedEntity} · {execution.timestamp}
        </span>
        <span>{execution.durationMs}ms (Simulated)</span>
      </div>

      {execution.status === 'Awaiting approval' && onResolveApproval ? (
        <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-frost/10 pt-2">
          <button
            type="button"
            onClick={() => onResolveApproval(execution.id, 'Approved')}
            className="inline-flex items-center gap-1 rounded-lg bg-success px-2.5 py-1 text-[11px] font-bold text-navy"
          >
            <Check className="h-3 w-3" aria-hidden="true" />
            Approve (Sim)
          </button>
          <button
            type="button"
            onClick={() => onResolveApproval(execution.id, 'Rejected')}
            className="inline-flex items-center gap-1 rounded-lg bg-coral px-2.5 py-1 text-[11px] font-bold text-navy"
          >
            <X className="h-3 w-3" aria-hidden="true" />
            Reject (Sim)
          </button>
        </div>
      ) : null}

      {expanded ? (
        <div className="mt-2.5 grid grid-cols-1 gap-2 border-t border-frost/10 pt-2 sm:grid-cols-2">
          <div>
            <span className="block text-[10px] font-bold uppercase text-powder">Input</span>
            <pre className="mt-1 overflow-x-auto rounded-lg bg-navy p-2 font-mono text-[10px] text-frost">
              {JSON.stringify(execution.inputParams, null, 2)}
            </pre>
          </div>
          <div>
            <span className="block text-[10px] font-bold uppercase text-powder">Output</span>
            <pre className="mt-1 overflow-x-auto rounded-lg bg-navy p-2 font-mono text-[10px] text-frost">
              {JSON.stringify(execution.outputResult, null, 2)}
            </pre>
          </div>
        </div>
      ) : null}
    </div>
  );
}
