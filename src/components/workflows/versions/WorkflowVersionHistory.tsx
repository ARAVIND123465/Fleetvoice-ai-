import { useMemo, useState } from 'react';
import { GitCompare, Lock, RotateCcw } from 'lucide-react';
import { compareWorkflowVersions } from '@/services/mockWorkflow.service';
import type { WorkflowVersion } from '@/types/workflow.types';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface WorkflowVersionHistoryProps {
  versions: ReadonlyArray<WorkflowVersion>;
  currentVersionNumber: number;
  onRestoreVersion: (versionId: string) => void;
}

export function WorkflowVersionHistory({
  versions,
  currentVersionNumber,
  onRestoreVersion,
}: WorkflowVersionHistoryProps): JSX.Element {
  const ordered = useMemo(
    () => [...versions].sort((a, b) => b.versionNumber - a.versionNumber),
    [versions],
  );

  const [baseVerId, setBaseVerId] = useState<string>(ordered[1]?.id ?? ordered[0]?.id ?? '');
  const [targetVerId, setTargetVerId] = useState<string>(ordered[0]?.id ?? '');
  const [confirmRestoreTarget, setConfirmRestoreTarget] = useState<WorkflowVersion | null>(null);

  const diff = useMemo(() => {
    const a = versions.find((v) => v.id === baseVerId);
    const b = versions.find((v) => v.id === targetVerId);
    if (!a || !b || a.id === b.id) return null;
    return compareWorkflowVersions(a, b);
  }, [versions, baseVerId, targetVerId]);

  return (
    <div className="space-y-5 text-xs">
      {versions.length >= 2 ? (
        <div className="fv-card space-y-3 p-4">
          <strong className="inline-flex items-center gap-1.5 font-display text-base font-semibold text-navy">
            <GitCompare className="h-4 w-4 text-coral-deep" aria-hidden="true" />
            Compare Immutable Versions
          </strong>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Base version to compare"
              value={baseVerId}
              onChange={(e) => setBaseVerId(e.target.value)}
              className="rounded-xl border border-navy/15 bg-frost/60 px-3 py-1.5 font-semibold text-navy"
            >
              {ordered.map((v) => (
                <option key={v.id} value={v.id}>
                  v{v.versionNumber} ({v.status})
                </option>
              ))}
            </select>
            <span className="font-semibold text-navy-muted">vs</span>
            <select
              aria-label="Target version to compare"
              value={targetVerId}
              onChange={(e) => setTargetVerId(e.target.value)}
              className="rounded-xl border border-navy/15 bg-frost/60 px-3 py-1.5 font-semibold text-navy"
            >
              {ordered.map((v) => (
                <option key={v.id} value={v.id}>
                  v{v.versionNumber} ({v.status})
                </option>
              ))}
            </select>
          </div>

          {diff ? (
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-navy/10 bg-frost/65 p-3 sm:grid-cols-5">
              <div>
                <span className="text-navy-muted">Added Nodes</span>
                <strong className="block font-mono text-success">
                  +{diff.addedNodeIds.length}
                </strong>
              </div>
              <div>
                <span className="text-navy-muted">Removed Nodes</span>
                <strong className="block font-mono text-coral-deep">
                  -{diff.removedNodeIds.length}
                </strong>
              </div>
              <div>
                <span className="text-navy-muted">Modified Configs</span>
                <strong className="block font-mono text-navy">{diff.modifiedNodeIds.length}</strong>
              </div>
              <div>
                <span className="text-navy-muted">Added Edges</span>
                <strong className="block font-mono text-navy">+{diff.addedEdgeCount}</strong>
              </div>
              <div>
                <span className="text-navy-muted">Removed Edges</span>
                <strong className="block font-mono text-navy">-{diff.removedEdgeCount}</strong>
              </div>
            </div>
          ) : (
            <p className="text-navy-muted">
              Select two distinct versions to inspect structural diffs.
            </p>
          )}
        </div>
      ) : null}

      <div className="space-y-3">
        {ordered.map((ver) => (
          <article
            key={ver.id}
            className="fv-card flex flex-wrap items-start justify-between gap-3 p-4"
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <strong className="font-mono text-sm text-navy">
                  Version v{ver.versionNumber}
                </strong>
                <StatusBadge
                  tone={
                    ver.status === 'Published'
                      ? 'success'
                      : ver.status === 'Draft'
                        ? 'coral'
                        : 'powder'
                  }
                >
                  {ver.status}
                </StatusBadge>
                {ver.immutable ? (
                  <span className="inline-flex items-center gap-1 rounded bg-frost px-2 py-0.5 text-[10px] font-bold text-navy-muted">
                    <Lock className="h-3 w-3" aria-hidden="true" />
                    Immutable Snapshot
                  </span>
                ) : null}
                {ver.versionNumber === currentVersionNumber ? (
                  <StatusBadge tone="navy">Current Active</StatusBadge>
                ) : null}
              </div>
              <p className="text-navy">{ver.description}</p>
              <p className="text-[11px] text-navy-muted">
                Created {ver.createdAt} by {ver.createdBy} · {ver.nodes.length} nodes ·{' '}
                {ver.edges.length} edges
              </p>
            </div>

            <button
              type="button"
              onClick={() => setConfirmRestoreTarget(ver)}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-navy/15 bg-frost px-3 font-semibold text-navy hover:bg-powder-soft"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Restore as New Draft
            </button>
          </article>
        ))}
      </div>

      <Dialog
        open={Boolean(confirmRestoreTarget)}
        onOpenChange={(open) => !open && setConfirmRestoreTarget(null)}
      >
        <DialogContent>
          <DialogTitle>
            Restore v{confirmRestoreTarget?.versionNumber} into a New Draft?
          </DialogTitle>
          <DialogDescription>
            Published version v{confirmRestoreTarget?.versionNumber} remains immutable. This creates
            a fresh Draft revision cloned from that snapshot.
          </DialogDescription>
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmRestoreTarget(null)}
              className="rounded-xl border border-navy/15 px-3 py-1.5 text-xs font-semibold text-navy"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (confirmRestoreTarget) onRestoreVersion(confirmRestoreTarget.id);
                setConfirmRestoreTarget(null);
              }}
              className="btn-primary text-xs"
            >
              Confirm Restore
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
