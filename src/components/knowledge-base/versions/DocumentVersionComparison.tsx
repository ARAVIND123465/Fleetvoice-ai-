import { GitCompare } from 'lucide-react';
import { compareDocumentVersions } from '@/services/mockKnowledgeBase.service';
import type { DocumentVersion } from '@/types/document.types';

interface DocumentVersionComparisonProps {
  older: DocumentVersion;
  newer: DocumentVersion;
}

export function DocumentVersionComparison({
  older,
  newer,
}: DocumentVersionComparisonProps): JSX.Element {
  const diff = compareDocumentVersions(older, newer);

  return (
    <div className="fv-card space-y-3 p-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong className="inline-flex items-center gap-1.5 font-display text-base font-semibold text-navy">
          <GitCompare className="h-4 w-4 text-coral-deep" aria-hidden="true" />
          Version Diff: {older.versionNumber} → {newer.versionNumber}
        </strong>
        <span className="font-mono text-[11px] text-navy-muted">
          Chunk delta: {diff.chunkDelta >= 0 ? `+${diff.chunkDelta}` : diff.chunkDelta} · Metadata
          changes: {diff.metadataChangedFields.length}
        </span>
      </div>

      {diff.metadataChangedFields.length > 0 ? (
        <p className="rounded-lg bg-frost px-3 py-1.5 font-mono text-[11px] text-navy">
          Changed metadata fields: {diff.metadataChangedFields.join(', ')}
        </p>
      ) : null}

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="rounded-xl border border-coral-deep/25 bg-coral-soft/30 p-3">
          <strong className="text-[11px] text-coral-ink">
            Removed / Replaced from {older.versionNumber}
          </strong>
          <ul className="mt-1 space-y-1 font-mono text-[11px] text-navy">
            {diff.removedTextLines.length === 0 ? (
              <li>No removed lines</li>
            ) : (
              diff.removedTextLines.map((line) => <li key={line}>- {line}</li>)
            )}
          </ul>
        </div>
        <div className="rounded-xl border border-success/25 bg-success-soft/30 p-3">
          <strong className="text-[11px] text-success">Added in {newer.versionNumber}</strong>
          <ul className="mt-1 space-y-1 font-mono text-[11px] text-navy">
            {diff.addedTextLines.length === 0 ? (
              <li>No added lines</li>
            ) : (
              diff.addedTextLines.map((line) => <li key={line}>+ {line}</li>)
            )}
          </ul>
        </div>
      </div>
    </div>
  );
}
