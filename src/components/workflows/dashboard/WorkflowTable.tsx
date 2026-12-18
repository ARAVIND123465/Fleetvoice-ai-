import { Archive, Copy, Edit3, History, Play, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Workflow } from '@/types/workflow.types';
import { EmptyState } from '@/components/shared/EmptyState';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface WorkflowTableProps {
  workflows: ReadonlyArray<Workflow>;
  onDuplicate: (id: string) => void;
  onTestRun: (workflow: Workflow) => void;
  onArchive: (workflow: Workflow) => void;
  onDeleteDraft: (workflow: Workflow) => void;
}

export function WorkflowTable({
  workflows,
  onDuplicate,
  onTestRun,
  onArchive,
  onDeleteDraft,
}: WorkflowTableProps): JSX.Element {
  if (workflows.length === 0) {
    return (
      <EmptyState
        title="No workflows match filters"
        description="Reset search, category, or status filters, or create a workflow from templates."
      />
    );
  }

  return (
    <div className="fv-card overflow-hidden text-xs">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1040px] border-collapse text-left">
          <thead>
            <tr className="border-b border-navy/10 bg-frost/80 text-[11px] font-bold uppercase text-navy-muted">
              <th className="px-3.5 py-3">Workflow</th>
              <th className="px-3.5 py-3">Category &amp; Trigger</th>
              <th className="px-3.5 py-3">Voice Agent</th>
              <th className="px-3.5 py-3">Graph / Version</th>
              <th className="px-3.5 py-3">Status</th>
              <th className="px-3.5 py-3">Sim Runs / Rate</th>
              <th className="px-3.5 py-3">Updated / Author</th>
              <th className="px-3.5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-navy/10">
            {workflows.map((wf) => (
              <tr key={wf.id} className="hover:bg-frost/50">
                <td className="px-3.5 py-3">
                  <Link
                    to={`/app/workflows/${wf.id}`}
                    className="font-mono font-bold text-navy hover:text-coral-deep hover:underline"
                  >
                    {wf.id}
                  </Link>
                  <div className="font-semibold text-navy">{wf.name}</div>
                </td>
                <td className="px-3.5 py-3">
                  <div className="font-semibold text-navy">{wf.category}</div>
                  <div className="text-[11px] text-navy-muted">{wf.trigger.type}</div>
                </td>
                <td className="px-3.5 py-3 text-navy">
                  {wf.associatedVoiceAgentName ?? 'Unassigned'}
                </td>
                <td className="px-3.5 py-3 font-mono text-navy">
                  {wf.nodes.length} nodes · v{wf.currentVersionNumber}
                </td>
                <td className="px-3.5 py-3">
                  <StatusBadge
                    tone={
                      wf.status === 'Published'
                        ? 'success'
                        : wf.status === 'Paused'
                          ? 'coral'
                          : 'powder'
                    }
                  >
                    {wf.status}
                  </StatusBadge>
                </td>
                <td className="px-3.5 py-3 font-mono text-navy">
                  {wf.simulatedExecutionCount} · {wf.successRatePct}%
                </td>
                <td className="px-3.5 py-3 text-navy-muted">
                  <div>{wf.lastModified}</div>
                  <div className="text-[11px]">{wf.createdBy}</div>
                </td>
                <td className="px-3.5 py-3 text-right">
                  <div className="flex justify-end gap-1">
                    <Link
                      to={`/app/workflows/${wf.id}/editor`}
                      className="inline-flex h-7 items-center gap-1 rounded-lg bg-navy px-2.5 font-semibold text-frost hover:bg-navy-mid"
                    >
                      <Edit3 className="h-3 w-3" aria-hidden="true" />
                      Edit
                    </Link>
                    <button
                      type="button"
                      onClick={() => onTestRun(wf)}
                      aria-label={`Test run ${wf.name}`}
                      className="grid h-7 w-7 place-items-center rounded-lg border border-navy/15 bg-frost text-navy"
                    >
                      <Play className="h-3 w-3" aria-hidden="true" />
                    </button>
                    <Link
                      to={`/app/workflows/${wf.id}/executions`}
                      aria-label={`Executions for ${wf.name}`}
                      className="grid h-7 w-7 place-items-center rounded-lg border border-navy/15 bg-frost text-navy"
                    >
                      <History className="h-3 w-3" aria-hidden="true" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => onDuplicate(wf.id)}
                      aria-label={`Duplicate ${wf.name}`}
                      className="grid h-7 w-7 place-items-center rounded-lg border border-navy/15 bg-frost text-navy"
                    >
                      <Copy className="h-3 w-3" aria-hidden="true" />
                    </button>
                    {wf.status === 'Draft' ? (
                      <button
                        type="button"
                        onClick={() => onDeleteDraft(wf)}
                        aria-label={`Delete draft ${wf.name}`}
                        className="grid h-7 w-7 place-items-center rounded-lg border border-coral-deep/30 bg-coral-soft/50 text-coral-ink"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden="true" />
                      </button>
                    ) : wf.status !== 'Archived' ? (
                      <button
                        type="button"
                        onClick={() => onArchive(wf)}
                        aria-label={`Archive ${wf.name}`}
                        className="grid h-7 w-7 place-items-center rounded-lg border border-navy/15 bg-frost text-navy-muted"
                      >
                        <Archive className="h-3 w-3" aria-hidden="true" />
                      </button>
                    ) : null}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
