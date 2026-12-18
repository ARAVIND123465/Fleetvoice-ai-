import { ArrowDown, ArrowUp, Play, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { RecoveryAction } from '@/types/recovery.types';
import { EmptyState } from '@/components/shared/EmptyState';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface RecoveryActionTimelineProps {
  actions: ReadonlyArray<RecoveryAction>;
  onMove: (actionId: string, direction: 'up' | 'down') => void;
  onRemove: (actionId: string) => void;
  onExecuteStep: (actionId: string) => void;
}

export function RecoveryActionTimeline({
  actions,
  onMove,
  onRemove,
  onExecuteStep,
}: RecoveryActionTimelineProps): JSX.Element {
  if (actions.length === 0) {
    return (
      <EmptyState
        title="No ordered recovery actions defined"
        description="Add simulated steps below to sequence approvals, tool calls, and recovery tasks."
      />
    );
  }

  return (
    <ol aria-label="Ordered recovery action steps" className="space-y-2.5 text-xs">
      {actions.map((act, index) => {
        const tone =
          act.status === 'Completed' || act.status === 'Approved'
            ? 'success'
            : act.status === 'Failed' ||
                act.status === 'Rejected' ||
                act.status === 'Awaiting approval'
              ? 'coral'
              : 'powder';

        return (
          <li key={act.id} className="fv-card p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-frost px-2 py-0.5 font-mono font-bold text-navy">
                    Step {act.stepOrder}
                  </span>
                  <strong className="text-navy">{act.title}</strong>
                  <StatusBadge tone={tone}>{act.status}</StatusBadge>
                </div>
                <p className="mt-1 text-navy-muted">{act.description}</p>
                <div className="mt-1.5 flex flex-wrap gap-3 text-[11px] text-navy-muted">
                  <span>Owner: {act.assignedOperator}</span>
                  {act.requiredToolId ? (
                    <span className="font-mono">Tool: {act.requiredToolId}</span>
                  ) : null}
                  {act.requiredApprovalId ? (
                    <Link
                      to={`/app/approvals/${act.requiredApprovalId}`}
                      className="font-mono font-bold text-coral-ink hover:underline"
                    >
                      Requires {act.requiredApprovalId}
                    </Link>
                  ) : null}
                  {act.prerequisiteActionIds.length > 0 ? (
                    <span>Depends on prior step(s)</span>
                  ) : null}
                </div>
                <p className="mt-1 text-[11px] font-medium text-navy">{act.outcomeNote}</p>
              </div>

              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  disabled={index === 0}
                  onClick={() => onMove(act.id, 'up')}
                  aria-label={`Move step ${act.stepOrder} up`}
                  className="grid h-7 w-7 place-items-center rounded-lg border border-navy/15 bg-frost text-navy disabled:opacity-40"
                >
                  <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  disabled={index === actions.length - 1}
                  onClick={() => onMove(act.id, 'down')}
                  aria-label={`Move step ${act.stepOrder} down`}
                  className="grid h-7 w-7 place-items-center rounded-lg border border-navy/15 bg-frost text-navy disabled:opacity-40"
                >
                  <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                {act.status !== 'Completed' && act.status !== 'Rejected' ? (
                  <button
                    type="button"
                    onClick={() => onExecuteStep(act.id)}
                    aria-label={`Execute step ${act.stepOrder}`}
                    className="inline-flex h-7 items-center gap-1 rounded-lg bg-navy px-2.5 font-semibold text-frost hover:bg-navy-mid"
                  >
                    <Play className="h-3 w-3" aria-hidden="true" />
                    Execute Step
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => onRemove(act.id)}
                  aria-label={`Remove step ${act.stepOrder}`}
                  className="grid h-7 w-7 place-items-center rounded-lg border border-coral-deep/25 bg-coral-soft/50 text-coral-ink"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
