import { Archive, Copy, Edit3, History, Pause, Play, Rocket, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Workflow } from '@/types/workflow.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface WorkflowCardProps {
  workflow: Workflow;
  onDuplicate: (id: string) => void;
  onTestRun: (workflow: Workflow) => void;
  onPublish: (id: string) => void;
  onPause: (id: string) => void;
  onArchive: (workflow: Workflow) => void;
  onDeleteDraft: (workflow: Workflow) => void;
}

export function WorkflowCard({
  workflow,
  onDuplicate,
  onTestRun,
  onPublish,
  onPause,
  onArchive,
  onDeleteDraft,
}: WorkflowCardProps): JSX.Element {
  const tone =
    workflow.status === 'Published'
      ? 'success'
      : workflow.status === 'Paused'
        ? 'coral'
        : workflow.status === 'Archived'
          ? 'navy'
          : 'powder';

  return (
    <article className="fv-card flex flex-col justify-between gap-4 p-5 text-xs">
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="font-mono font-bold text-navy-muted">{workflow.id}</span>
            <StatusBadge tone={tone}>{workflow.status}</StatusBadge>
          </div>
          <span className="font-mono text-[11px] font-semibold text-navy-muted">
            v{workflow.currentVersionNumber} · {workflow.nodes.length} nodes
          </span>
        </div>

        <Link
          to={`/app/workflows/${workflow.id}`}
          className="block font-display text-lg font-semibold text-navy hover:underline"
        >
          {workflow.name}
        </Link>
        <p className="line-clamp-2 leading-relaxed text-navy-muted">{workflow.description}</p>

        <dl className="grid grid-cols-2 gap-2 rounded-xl border border-navy/10 bg-frost/60 p-3 text-[11px]">
          <div>
            <dt className="text-navy-muted">Trigger</dt>
            <dd className="truncate font-semibold text-navy">{workflow.trigger.type}</dd>
          </div>
          <div>
            <dt className="text-navy-muted">Voice Agent</dt>
            <dd className="truncate font-semibold text-navy">
              {workflow.associatedVoiceAgentName ?? 'None'}
            </dd>
          </div>
          <div>
            <dt className="text-navy-muted">Simulated Runs</dt>
            <dd className="font-mono font-bold text-navy">{workflow.simulatedExecutionCount}</dd>
          </div>
          <div>
            <dt className="text-navy-muted">Success Rate (Sim)</dt>
            <dd className="font-mono font-bold text-navy">{workflow.successRatePct}%</dd>
          </div>
        </dl>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-navy/10 pt-3">
        <div className="flex flex-wrap gap-1.5">
          <Link
            to={`/app/workflows/${workflow.id}/editor`}
            className="inline-flex h-8 items-center gap-1 rounded-lg bg-navy px-2.5 font-semibold text-frost hover:bg-navy-mid"
          >
            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
            Editor
          </Link>
          <button
            type="button"
            onClick={() => onTestRun(workflow)}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-navy/15 bg-frost px-2.5 font-semibold text-navy hover:bg-powder-soft"
          >
            <Play className="h-3 w-3" aria-hidden="true" />
            Test
          </button>
          <Link
            to={`/app/workflows/${workflow.id}/executions`}
            aria-label={`View execution history for ${workflow.name}`}
            className="grid h-8 w-8 place-items-center rounded-lg border border-navy/15 bg-frost text-navy hover:bg-powder-soft"
          >
            <History className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={() => onDuplicate(workflow.id)}
            aria-label={`Duplicate ${workflow.name}`}
            className="grid h-8 w-8 place-items-center rounded-lg border border-navy/15 bg-frost text-navy hover:bg-powder-soft"
          >
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center gap-1">
          {workflow.status !== 'Published' && workflow.status !== 'Archived' ? (
            <button
              type="button"
              onClick={() => onPublish(workflow.id)}
              aria-label={`Publish ${workflow.name}`}
              className="grid h-8 w-8 place-items-center rounded-lg border border-success/30 bg-success-soft text-success"
            >
              <Rocket className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
          {workflow.status === 'Published' ? (
            <button
              type="button"
              onClick={() => onPause(workflow.id)}
              aria-label={`Pause ${workflow.name}`}
              className="grid h-8 w-8 place-items-center rounded-lg border border-coral-deep/30 bg-coral-soft/50 text-coral-ink"
            >
              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
          {workflow.status === 'Draft' ? (
            <button
              type="button"
              onClick={() => onDeleteDraft(workflow)}
              aria-label={`Delete draft ${workflow.name}`}
              className="grid h-8 w-8 place-items-center rounded-lg border border-coral-deep/30 bg-coral-soft/50 text-coral-ink"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : workflow.status !== 'Archived' ? (
            <button
              type="button"
              onClick={() => onArchive(workflow)}
              aria-label={`Archive ${workflow.name}`}
              className="grid h-8 w-8 place-items-center rounded-lg border border-navy/15 bg-frost text-navy-muted hover:text-coral-deep"
            >
              <Archive className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>
    </article>
  );
}
