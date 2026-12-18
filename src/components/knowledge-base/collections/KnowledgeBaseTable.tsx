import { Archive, Bot, Copy, FileText, Settings } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { KnowledgeDocument, DocumentChunk } from '@/types/document.types';
import type { KnowledgeBase } from '@/types/knowledgeBase.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface KnowledgeBaseTableProps {
  collections: ReadonlyArray<KnowledgeBase>;
  documents: ReadonlyArray<KnowledgeDocument>;
  chunks: ReadonlyArray<DocumentChunk>;
  onDuplicate: (kbId: string) => void;
  onArchiveClick: (kb: KnowledgeBase) => void;
}

export function KnowledgeBaseTable({
  collections,
  documents,
  chunks,
  onDuplicate,
  onArchiveClick,
}: KnowledgeBaseTableProps): JSX.Element {
  return (
    <div className="fv-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[960px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-navy/10 bg-frost/75 text-[11px] uppercase tracking-wider text-navy-muted">
              <th className="px-4 py-3 font-semibold">Knowledge Base</th>
              <th className="px-4 py-3 font-semibold">Category</th>
              <th className="px-4 py-3 font-semibold">Docs (Pub / Total)</th>
              <th className="px-4 py-3 font-semibold">Simulated Chunks</th>
              <th className="px-4 py-3 font-semibold">Agents</th>
              <th className="px-4 py-3 font-semibold">Owner</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-navy/10">
            {collections.map((kb) => {
              const kbDocs = documents.filter((d) => d.knowledgeBaseId === kb.id);
              const pubCount = kbDocs.filter((d) => d.publicationStatus === 'Published').length;
              const chunkCount = chunks.filter((c) => c.knowledgeBaseId === kb.id).length;
              return (
                <tr key={kb.id} className="hover:bg-frost/50">
                  <td className="px-4 py-3">
                    <Link
                      to={`/app/knowledge-base/${kb.id}`}
                      className="font-semibold text-navy hover:text-coral-deep"
                    >
                      {kb.name}
                    </Link>
                    <p className="font-mono text-[10px] text-navy-muted">
                      {kb.id} · Updated {kb.lastUpdated}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-navy-muted">{kb.category}</td>
                  <td className="px-4 py-3 font-mono font-semibold text-navy">
                    {pubCount} / {kbDocs.length}
                  </td>
                  <td className="px-4 py-3 font-mono text-navy">{chunkCount}</td>
                  <td className="px-4 py-3 font-mono text-navy">{kb.connectedAgentIds.length}</td>
                  <td className="px-4 py-3 text-navy">{kb.owner}</td>
                  <td className="px-4 py-3">
                    <StatusBadge
                      tone={
                        kb.publicationStatus === 'Published'
                          ? 'success'
                          : kb.publicationStatus === 'Archived'
                            ? 'coral'
                            : 'powder'
                      }
                    >
                      {kb.publicationStatus}
                    </StatusBadge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Link
                        to={`/app/knowledge-base/${kb.id}/documents`}
                        className="inline-flex items-center gap-1 rounded-lg bg-navy px-2.5 py-1 text-[11px] font-semibold text-frost hover:bg-navy-mid"
                      >
                        <FileText className="h-3 w-3" aria-hidden="true" />
                        Docs
                      </Link>
                      <Link
                        to={`/app/knowledge-base/${kb.id}/agents`}
                        className="inline-flex items-center gap-1 rounded-lg border border-navy/15 bg-frost px-2.5 py-1 text-[11px] font-semibold text-navy hover:bg-powder-soft"
                      >
                        <Bot className="h-3 w-3" aria-hidden="true" />
                        Agents
                      </Link>
                      <Link
                        to={`/app/knowledge-base/${kb.id}/settings`}
                        aria-label={`Retrieval settings for ${kb.name}`}
                        className="inline-flex items-center rounded-lg border border-navy/15 bg-surface px-2 py-1 text-navy hover:bg-powder-soft"
                      >
                        <Settings className="h-3 w-3" aria-hidden="true" />
                      </Link>
                      <button
                        type="button"
                        aria-label={`Duplicate ${kb.name}`}
                        onClick={() => onDuplicate(kb.id)}
                        className="inline-flex items-center rounded-lg border border-navy/15 bg-surface px-2 py-1 text-navy hover:bg-powder-soft"
                      >
                        <Copy className="h-3 w-3" aria-hidden="true" />
                      </button>
                      {kb.publicationStatus !== 'Archived' ? (
                        <button
                          type="button"
                          aria-label={`Archive ${kb.name}`}
                          onClick={() => onArchiveClick(kb)}
                          className="inline-flex items-center rounded-lg border border-coral-deep/25 bg-coral-soft/40 px-2 py-1 text-coral-ink hover:bg-coral-soft"
                        >
                          <Archive className="h-3 w-3" aria-hidden="true" />
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
