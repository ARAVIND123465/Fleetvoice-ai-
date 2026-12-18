import { useMemo, useState } from 'react';
import { AlertTriangle, Check, Copy, EyeOff, RotateCcw } from 'lucide-react';
import type { DocumentChunk } from '@/types/document.types';
import { EmptyState } from '@/components/shared/EmptyState';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface DocumentChunkViewerProps {
  chunks: ReadonlyArray<DocumentChunk>;
  showDocumentFilter?: boolean;
  onToggleExcludeChunk: (chunkId: string) => void;
}

export function DocumentChunkViewer({
  chunks,
  showDocumentFilter = true,
  onToggleExcludeChunk,
}: DocumentChunkViewerProps): JSX.Element {
  const [search, setSearch] = useState('');
  const [docFilter, setDocFilter] = useState('All');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const uniqueDocs = useMemo(() => {
    const map = new Map<string, string>();
    chunks.forEach((c) => map.set(c.documentId, c.documentTitle));
    return Array.from(map.entries());
  }, [chunks]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return chunks.filter((c) => {
      if (docFilter !== 'All' && c.documentId !== docFilter) return false;
      if (!q) return true;
      return (
        c.text.toLowerCase().includes(q) ||
        c.sectionReference.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q)
      );
    });
  }, [chunks, search, docFilter]);

  const handleCopy = (chunk: DocumentChunk) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(chunk.text);
    }
    setCopiedId(chunk.id);
    window.setTimeout(() => setCopiedId(null), 1200);
  };

  return (
    <div className="space-y-4 text-xs">
      <div className="fv-card flex flex-wrap items-center gap-3 p-4">
        <input
          type="search"
          aria-label="Search document chunks"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search chunk ID, section reference, or text..."
          className="min-w-[220px] flex-1 rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
        />

        {showDocumentFilter ? (
          <select
            aria-label="Filter chunks by document"
            value={docFilter}
            onChange={(e) => setDocFilter(e.target.value)}
            className="rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 font-semibold text-navy"
          >
            <option value="All">All Documents ({chunks.length} chunks)</option>
            {uniqueDocs.map(([id, title]) => (
              <option key={id} value={id}>
                {title}
              </option>
            ))}
          </select>
        ) : null}
      </div>

      <p className="text-[11px] text-navy-muted">
        Note: Token counts below are rough character-ratio estimates (chars/4). No real tokenizer or
        embedding vector store is connected. Modifying chunk inclusion on a Published document
        creates a new Draft revision automatically.
      </p>

      {filtered.length === 0 ? (
        <EmptyState
          title="No matching simulated chunks"
          description="Try clearing the search query or run simulated processing on pending documents."
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((chunk) => (
            <article
              key={chunk.id}
              className={`fv-card space-y-2.5 p-4 ${
                chunk.containsInjectionRisk ? 'border-coral-deep/40 bg-coral-soft/25' : ''
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <strong className="font-mono text-navy">{chunk.id}</strong>
                  <StatusBadge tone="powder">
                    Chunk #{chunk.chunkIndex} · {chunk.documentVersion}
                  </StatusBadge>
                  <StatusBadge
                    tone={
                      chunk.indexingStatus === 'Indexed (Simulated)'
                        ? 'success'
                        : chunk.indexingStatus === 'Flagged' ||
                            chunk.indexingStatus === 'Excluded in Draft'
                          ? 'coral'
                          : 'powder'
                    }
                  >
                    {chunk.indexingStatus}
                  </StatusBadge>
                  <span className="text-[11px] text-navy-muted">{chunk.sectionReference}</span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleCopy(chunk)}
                    className="inline-flex items-center gap-1 rounded-lg border border-navy/15 bg-frost px-2.5 py-1 text-[11px] font-semibold text-navy hover:bg-powder-soft"
                  >
                    {copiedId === chunk.id ? (
                      <>
                        <Check className="h-3 w-3 text-success" aria-hidden="true" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" aria-hidden="true" />
                        Copy Text
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleExcludeChunk(chunk.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-navy/15 bg-surface px-2.5 py-1 text-[11px] font-semibold text-navy hover:bg-powder-soft"
                  >
                    {chunk.excludedInDraft ? (
                      <>
                        <RotateCcw className="h-3 w-3" aria-hidden="true" />
                        Re-enable in Draft
                      </>
                    ) : (
                      <>
                        <EyeOff className="h-3 w-3" aria-hidden="true" />
                        Exclude in Draft
                      </>
                    )}
                  </button>
                </div>
              </div>

              {chunk.containsInjectionRisk ? (
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-coral-ink">
                  <AlertTriangle className="h-3.5 w-3.5 text-coral-deep" aria-hidden="true" />
                  Prompt-injection pattern detected — blocked from operational policy execution.
                </div>
              ) : null}

              <p className="rounded-xl border border-navy/10 bg-frost/75 p-3 leading-relaxed text-navy">
                {chunk.text}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-navy-muted">
                <span>
                  Language: <strong className="text-navy">{chunk.language}</strong> ·{' '}
                  {chunk.charCount} chars · Est. ~{chunk.estimatedTokenCount} tokens
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {Object.entries(chunk.metadata).map(([k, v]) => (
                    <span
                      key={k}
                      className="rounded-md border border-navy/10 bg-surface px-2 py-0.5 font-mono text-[10px] text-navy"
                    >
                      {k}: {v}
                    </span>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
