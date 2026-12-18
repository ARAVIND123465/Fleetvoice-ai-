import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { WorkflowValidationResult } from '@/types/workflow.types';

interface WorkflowValidationPanelProps {
  validation: WorkflowValidationResult | null;
  onSelectNode: (nodeId: string) => void;
}

export function WorkflowValidationPanel({
  validation,
  onSelectNode,
}: WorkflowValidationPanelProps): JSX.Element | null {
  if (!validation) return null;

  return (
    <div
      role={validation.valid ? 'status' : 'alert'}
      className="rounded-2xl border border-navy/10 bg-surface p-3.5 text-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        {validation.valid ? (
          <strong className="inline-flex items-center gap-1.5 text-success">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Workflow graph valid ({validation.warnings.length} warning(s)) · Checked{' '}
            {validation.checkedAt}
          </strong>
        ) : (
          <strong className="inline-flex items-center gap-1.5 text-coral-ink">
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            {validation.errors.length} graph error(s) — fix before publishing
          </strong>
        )}
      </div>

      {validation.errors.length > 0 || validation.warnings.length > 0 ? (
        <ul className="mt-2 space-y-1">
          {validation.errors.map((err) => (
            <li
              key={err.id}
              className="flex items-center justify-between gap-2 rounded-lg bg-coral-soft/50 px-2.5 py-1.5 text-coral-ink"
            >
              <span>
                <strong className="font-mono">{err.code}:</strong> {err.message}
              </span>
              {err.nodeId ? (
                <button
                  type="button"
                  onClick={() => onSelectNode(err.nodeId as string)}
                  className="shrink-0 font-bold underline"
                >
                  Focus Node
                </button>
              ) : null}
            </li>
          ))}
          {validation.warnings.map((w) => (
            <li
              key={w.id}
              className="flex items-center justify-between gap-2 rounded-lg bg-powder-soft/45 px-2.5 py-1.5 text-navy"
            >
              <span>
                <strong className="font-mono">{w.code}:</strong> {w.message}
              </span>
              {w.nodeId ? (
                <button
                  type="button"
                  onClick={() => onSelectNode(w.nodeId as string)}
                  className="shrink-0 font-bold underline"
                >
                  Focus Node
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
