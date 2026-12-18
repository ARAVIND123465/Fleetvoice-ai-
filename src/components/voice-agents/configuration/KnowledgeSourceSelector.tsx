import { useMemo, useState } from 'react';
import { BookOpen, ExternalLink, FlaskConical, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { MOCK_KNOWLEDGE_SOURCES } from '@/data/businessTools.mock';
import { useKnowledgeBaseStore } from '@/stores/knowledgeBase.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import type { KnowledgeCategory } from '@/types/voiceAgent.types';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { cn } from '@/lib/utils';

const KB_CATEGORIES: ReadonlyArray<'All' | KnowledgeCategory> = [
  'All',
  'Company policies',
  'Driver operating procedures',
  'Breakdown response procedures',
  'Shipment handling instructions',
  'Warehouse procedures',
  'Customer support policies',
  'Escalation guidelines',
];

interface KnowledgeSourceSelectorProps {
  selectedIds: ReadonlyArray<string>;
  onToggleSource: (sourceId: string) => void;
}

export function KnowledgeSourceSelector({
  selectedIds,
  onToggleSource,
}: KnowledgeSourceSelectorProps): JSX.Element {
  const activeWorkspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const allKbs = useKnowledgeBaseStore((s) => s.knowledgeBases);
  const wsKbsCount = useMemo(
    () =>
      allKbs.filter(
        (kb) => kb.workspaceId === activeWorkspaceId && kb.publicationStatus !== 'Archived',
      ).length,
    [allKbs, activeWorkspaceId],
  );
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | KnowledgeCategory>('All');
  const [previewId, setPreviewId] = useState<string>(MOCK_KNOWLEDGE_SOURCES[0].id);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MOCK_KNOWLEDGE_SOURCES.filter((doc) => {
      if (categoryFilter !== 'All' && doc.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        doc.title.toLowerCase().includes(q) ||
        doc.category.toLowerCase().includes(q) ||
        doc.excerpt.toLowerCase().includes(q)
      );
    });
  }, [query, categoryFilter]);

  const previewDoc =
    MOCK_KNOWLEDGE_SOURCES.find((d) => d.id === previewId) ?? MOCK_KNOWLEDGE_SOURCES[0];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-navy" aria-hidden="true" />
          <strong className="text-sm font-bold text-navy">Simulated Knowledge Base Sources</strong>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/app/knowledge-base"
            className="inline-flex items-center gap-1 rounded-xl border border-navy/15 bg-frost px-2.5 py-1 text-[11px] font-semibold text-navy hover:bg-powder-soft"
          >
            {wsKbsCount} Workspace KBs
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </Link>
          <Link
            to="/app/knowledge-base/playground"
            className="inline-flex items-center gap-1 rounded-xl border border-navy/15 bg-surface px-2.5 py-1 text-[11px] font-semibold text-navy hover:bg-powder-soft"
          >
            <FlaskConical className="h-3 w-3 text-coral-deep" aria-hidden="true" />
            Test Retrieval
          </Link>
          <StatusBadge tone="powder">{selectedIds.length} Selected Documents</StatusBadge>
        </div>
      </div>

      <div className="flex flex-wrap gap-2.5">
        <div className="relative min-w-[200px] flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-navy-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search knowledge sources"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search operational SOPs or policies…"
            className="min-h-[38px] w-full rounded-xl border border-navy/15 bg-frost pl-8 pr-3 text-xs text-navy"
          />
        </div>

        <select
          aria-label="Filter knowledge sources by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as 'All' | KnowledgeCategory)}
          className="min-h-[38px] rounded-xl border border-navy/15 bg-frost px-3 text-xs font-semibold text-navy"
        >
          {KB_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.25fr_1fr]">
        <div className="space-y-2">
          {filtered.map((doc) => {
            const selected = selectedIds.includes(doc.id);
            return (
              <div
                key={doc.id}
                className={cn(
                  'flex items-start justify-between gap-3 rounded-xl border p-3 transition-colors',
                  selected ? 'border-navy bg-powder-soft/55' : 'border-navy/10 bg-frost/60',
                )}
              >
                <label className="flex flex-1 cursor-pointer items-start gap-2.5 text-xs">
                  <input
                    type="checkbox"
                    checked={selected}
                    onChange={() => onToggleSource(doc.id)}
                    className="mt-0.5 h-4 w-4 accent-coral"
                  />
                  <span>
                    <strong className="block font-bold text-navy">{doc.title}</strong>
                    <span className="block text-[11px] text-navy-muted">
                      {doc.category} · {doc.documentVersion} · {doc.updatedAt}
                    </span>
                  </span>
                </label>

                <button
                  type="button"
                  onClick={() => setPreviewId(doc.id)}
                  className="shrink-0 rounded-lg border border-navy/15 bg-surface px-2.5 py-1 text-[11px] font-semibold text-navy hover:bg-powder-soft"
                >
                  Preview
                </button>
              </div>
            );
          })}
        </div>

        <div className="rounded-2xl border border-navy/15 bg-frost/75 p-4 text-xs">
          <div className="flex items-center justify-between gap-2">
            <StatusBadge tone="powder">Simulated Retrieval Preview</StatusBadge>
            <span className="text-[11px] font-semibold text-navy-muted">{previewDoc.status}</span>
          </div>
          <h3 className="mt-2.5 font-display text-base font-semibold text-navy">
            {previewDoc.title}
          </h3>
          <p className="mt-1 text-[11px] text-navy-muted">
            {previewDoc.category} · {previewDoc.documentVersion}
          </p>
          <p className="mt-3 rounded-xl border border-navy/10 bg-surface p-3 leading-relaxed text-navy">
            {previewDoc.excerpt}
          </p>
          <p className="mt-3 text-[11px] text-navy-muted">
            Note: No real embeddings, vector store, or RAG pipeline is connected in this frontend
            task.
          </p>
        </div>
      </div>
    </div>
  );
}
