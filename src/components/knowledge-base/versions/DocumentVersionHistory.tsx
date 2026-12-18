import { useMemo, useState } from 'react';
import { Lock, RotateCcw } from 'lucide-react';
import type { DocumentVersion } from '@/types/document.types';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { DocumentVersionComparison } from './DocumentVersionComparison';

interface DocumentVersionHistoryProps {
  versions: ReadonlyArray<DocumentVersion>;
  currentVersionNumber: string;
  onRestoreVersion: (versionId: string) => void;
}

export function DocumentVersionHistory({
  versions,
  currentVersionNumber,
  onRestoreVersion,
}: DocumentVersionHistoryProps): JSX.Element {
  const ordered = useMemo(() => [...versions].reverse(), [versions]);
  const [baseId, setBaseId] = useState(ordered[1]?.id ?? ordered[0]?.id ?? '');
  const [targetId, setTargetId] = useState(ordered[0]?.id ?? '');
  const [restoreTarget, setRestoreTarget] = useState<DocumentVersion | null>(null);

  const baseVer = versions.find((v) => v.id === baseId);
  const targetVer = versions.find((v) => v.id === targetId);

  return (
    <div className="space-y-4 text-xs">
      {versions.length >= 2 ? (
        <div className="space-y-3">
          <div className="fv-card flex flex-wrap items-center gap-2 p-3">
            <span className="font-semibold text-navy">Compare Historical Snapshots:</span>
            <select
              aria-label="Older document version"
              value={baseId}
              onChange={(e) => setBaseId(e.target.value)}
              className="rounded-xl border border-navy/15 bg-frost/70 px-3 py-1.5 font-semibold text-navy"
            >
              {ordered.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.versionNumber} ({v.publicationStatus})
                </option>
              ))}
            </select>
            <span>vs</span>
            <select
              aria-label="Newer document version"
              value={targetId}
              onChange={(e) => setTargetId(e.target.value)}
              className="rounded-xl border border-navy/15 bg-frost/70 px-3 py-1.5 font-semibold text-navy"
            >
              {ordered.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.versionNumber} ({v.publicationStatus})
                </option>
              ))}
            </select>
          </div>
          {baseVer && targetVer && baseVer.id !== targetVer.id ? (
            <DocumentVersionComparison older={baseVer} newer={targetVer} />
          ) : null}
        </div>
      ) : null}

      <div className="space-y-2.5">
        {ordered.map((ver) => (
          <article
            key={ver.id}
            className="fv-card flex flex-wrap items-start justify-between gap-3 p-4"
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <strong className="font-mono text-sm text-navy">{ver.versionNumber}</strong>
                <StatusBadge
                  tone={
                    ver.publicationStatus === 'Published'
                      ? 'success'
                      : ver.publicationStatus === 'Superseded'
                        ? 'powder'
                        : 'coral'
                  }
                >
                  {ver.publicationStatus}
                </StatusBadge>
                {ver.immutable ? (
                  <span className="inline-flex items-center gap-1 rounded bg-frost px-2 py-0.5 text-[10px] font-bold text-navy-muted">
                    <Lock className="h-3 w-3" aria-hidden="true" />
                    Immutable Citation Snapshot
                  </span>
                ) : null}
                {ver.versionNumber === currentVersionNumber ? (
                  <StatusBadge tone="navy">Current Active</StatusBadge>
                ) : null}
              </div>
              <p className="text-navy">{ver.changeDescription}</p>
              <p className="text-[11px] text-navy-muted">
                Created {ver.createdAt} by {ver.createdBy} · {ver.chunkCount} chunks ·{' '}
                {ver.connectedAgentIds.length} connected agent(s)
              </p>
            </div>

            <button
              type="button"
              onClick={() => setRestoreTarget(ver)}
              className="inline-flex items-center gap-1 rounded-xl border border-navy/15 bg-frost px-3 py-1.5 font-semibold text-navy hover:bg-powder-soft"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Restore as New Draft
            </button>
          </article>
        ))}
      </div>

      <Dialog open={Boolean(restoreTarget)} onOpenChange={(o) => !o && setRestoreTarget(null)}>
        <DialogContent>
          <DialogTitle>Restore {restoreTarget?.versionNumber} as New Draft?</DialogTitle>
          <DialogDescription>
            Historical published and superseded versions remain immutable so conversation audit
            citations never change silently. This creates a brand-new editable Draft revision.
          </DialogDescription>
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRestoreTarget(null)}
              className="rounded-xl border border-navy/15 px-3 py-1.5 text-xs font-semibold text-navy"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (restoreTarget) onRestoreVersion(restoreTarget.id);
                setRestoreTarget(null);
              }}
              className="btn-primary text-xs"
            >
              Confirm Restore Draft
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
