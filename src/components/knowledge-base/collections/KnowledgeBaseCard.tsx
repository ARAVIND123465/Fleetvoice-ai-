import { Archive, Bot, Copy, FileText, FolderOpen, Settings } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { KnowledgeBase } from '@/types/knowledgeBase.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface KnowledgeBaseCardProps {
  kb: KnowledgeBase;
  documentCount: number;
  publishedCount: number;
  chunkCount: number;
  onDuplicate: (kbId: string) => void;
  onArchiveClick: (kb: KnowledgeBase) => void;
}

export function KnowledgeBaseCard({
  kb,
  documentCount,
  publishedCount,
  chunkCount,
  onDuplicate,
  onArchiveClick,
}: KnowledgeBaseCardProps): JSX.Element {
  return (
    <article className="fv-card flex flex-col justify-between gap-4 p-5 text-xs">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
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
          <span className="font-mono text-[10px] font-bold text-navy-muted">
            {kb.id} · {kb.lastUpdated}
          </span>
        </div>

        <div>
          <Link
            to={`/app/knowledge-base/${kb.id}`}
            className="font-display text-lg font-semibold text-navy hover:text-coral-deep"
          >
            {kb.name}
          </Link>
          <p className="mt-1 leading-relaxed text-navy-muted">{kb.description}</p>
        </div>

        <div className="grid grid-cols-3 gap-2 rounded-xl border border-navy/10 bg-frost/70 p-2.5 text-center">
          <div>
            <span className="block text-[10px] font-semibold uppercase text-navy-muted">Docs</span>
            <strong className="font-mono text-sm text-navy">
              {publishedCount}/{documentCount}
            </strong>
          </div>
          <div>
            <span className="block text-[10px] font-semibold uppercase text-navy-muted">
              Chunks (Sim)
            </span>
            <strong className="font-mono text-sm text-navy">{chunkCount}</strong>
          </div>
          <div>
            <span className="block text-[10px] font-semibold uppercase text-navy-muted">
              Agents
            </span>
            <strong className="font-mono text-sm text-navy">{kb.connectedAgentIds.length}</strong>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-navy-muted">
          <span>
            Category: <strong className="text-navy">{kb.category}</strong>
          </span>
          <span>
            Owner: <strong className="text-navy">{kb.owner}</strong>
          </span>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 border-t border-navy/10 pt-3">
        <Link
          to={`/app/knowledge-base/${kb.id}/documents`}
          className="inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-navy px-2.5 font-semibold text-frost hover:bg-navy-mid"
        >
          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
          Documents
        </Link>
        <Link
          to={`/app/knowledge-base/${kb.id}/agents`}
          className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-navy/15 bg-frost px-2.5 font-semibold text-navy hover:bg-powder-soft"
        >
          <Bot className="h-3.5 w-3.5" aria-hidden="true" />
          Agents
        </Link>
        <Link
          to={`/app/knowledge-base/${kb.id}/settings`}
          className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-navy/15 bg-surface px-2.5 font-semibold text-navy hover:bg-powder-soft"
        >
          <Settings className="h-3.5 w-3.5" aria-hidden="true" />
          Retrieval
        </Link>
        <Link
          to={`/app/knowledge-base/${kb.id}`}
          aria-label={`Inspect collection ${kb.name}`}
          className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-navy/15 bg-surface px-2.5 font-semibold text-navy hover:bg-powder-soft"
        >
          <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
          Open
        </Link>
        <button
          type="button"
          aria-label={`Duplicate ${kb.name}`}
          onClick={() => onDuplicate(kb.id)}
          className="inline-flex min-h-[32px] items-center rounded-lg border border-navy/15 bg-surface px-2 text-navy hover:bg-powder-soft"
        >
          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        {kb.publicationStatus !== 'Archived' ? (
          <button
            type="button"
            aria-label={`Archive ${kb.name}`}
            onClick={() => onArchiveClick(kb)}
            className="inline-flex min-h-[32px] items-center rounded-lg border border-coral-deep/25 bg-coral-soft/40 px-2 text-coral-ink hover:bg-coral-soft"
          >
            <Archive className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ) : null}
      </div>
    </article>
  );
}
