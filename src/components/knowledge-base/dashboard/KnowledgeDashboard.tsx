import { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  BookOpen,
  Bot,
  CheckCircle2,
  Clock,
  FileText,
  FlaskConical,
  LayoutGrid,
  Plus,
  Table2,
  UploadCloud,
  XCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { KNOWLEDGE_CATEGORIES } from '@/schemas/knowledgeBase.schema';
import { calculateKnowledgeKPIs } from '@/services/mockKnowledgeBase.service';
import { useKnowledgeBaseStore } from '@/stores/knowledgeBase.store';
import { useRetrievalPlaygroundStore } from '@/stores/retrievalPlayground.store';
import { useVoiceAgentsStore } from '@/stores/voiceAgents.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import type {
  KnowledgeBase,
  KnowledgeCategory,
  KnowledgeCollectionPublicationStatus,
} from '@/types/knowledgeBase.types';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { KnowledgeBaseCard } from '../collections/KnowledgeBaseCard';
import { KnowledgeBaseTable } from '../collections/KnowledgeBaseTable';
import { KnowledgeKPICard } from './KnowledgeKPICard';

export function KnowledgeDashboard(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const allKbs = useKnowledgeBaseStore((s) => s.knowledgeBases);
  const allDocs = useKnowledgeBaseStore((s) => s.documents);
  const allChunks = useKnowledgeBaseStore((s) => s.chunks);
  const duplicateKnowledgeBase = useKnowledgeBaseStore((s) => s.duplicateKnowledgeBase);
  const archiveKnowledgeBase = useKnowledgeBaseStore((s) => s.archiveKnowledgeBase);

  const retrievalHistory = useRetrievalPlaygroundStore((s) => s.history);
  const allAgents = useVoiceAgentsStore((s) => s.agents);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | KnowledgeCategory>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | KnowledgeCollectionPublicationStatus>(
    'All',
  );
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [archiveTarget, setArchiveTarget] = useState<KnowledgeBase | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const wsKbs = useMemo(
    () => allKbs.filter((kb) => kb.workspaceId === activeWorkspace.id),
    [allKbs, activeWorkspace.id],
  );
  const wsDocs = useMemo(
    () => allDocs.filter((d) => d.workspaceId === activeWorkspace.id),
    [allDocs, activeWorkspace.id],
  );
  const wsChunks = useMemo(
    () => allChunks.filter((c) => c.workspaceId === activeWorkspace.id),
    [allChunks, activeWorkspace.id],
  );
  const wsAgents = useMemo(
    () => allAgents.filter((a) => a.workspaceId === activeWorkspace.id),
    [allAgents, activeWorkspace.id],
  );
  const wsRuns = useMemo(
    () => retrievalHistory.filter((r) => r.query.workspaceId === activeWorkspace.id),
    [retrievalHistory, activeWorkspace.id],
  );

  const kpis = useMemo(
    () =>
      calculateKnowledgeKPIs({
        knowledgeBases: wsKbs,
        documents: wsDocs,
        retrievalHistoryCount: wsRuns.length,
      }),
    [wsKbs, wsDocs, wsRuns.length],
  );

  const filteredKbs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return wsKbs.filter((kb) => {
      if (categoryFilter !== 'All' && kb.category !== categoryFilter) return false;
      if (statusFilter !== 'All' && kb.publicationStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        kb.name.toLowerCase().includes(q) ||
        kb.description.toLowerCase().includes(q) ||
        kb.owner.toLowerCase().includes(q) ||
        kb.id.toLowerCase().includes(q)
      );
    });
  }, [wsKbs, search, categoryFilter, statusFilter]);

  const confirmArchive = () => {
    if (!archiveTarget) return;
    const result = archiveKnowledgeBase(archiveTarget.id, wsAgents);
    if (result.ok) {
      setNotice({
        ok: true,
        text: `Archived collection ${archiveTarget.name} (${archiveTarget.id}).`,
      });
    } else {
      setNotice({ ok: false, text: result.error ?? 'Could not archive collection.' });
    }
    setArchiveTarget(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · RAG Knowledge Studio`}
        title="AI Knowledge Base & RAG Management"
        description="Organize operational SOPs, manage simulated chunking and review gates, map Voice Agent access, and test citation-backed retrieval."
        badgeLabel="Simulation Mode · No Live Vector DB"
        badgeTone="powder"
        actions={
          <>
            <Link
              to="/app/knowledge-base/playground"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-navy px-3 text-xs font-semibold text-frost hover:bg-navy-mid"
            >
              <FlaskConical className="h-3.5 w-3.5 text-coral" aria-hidden="true" />
              Test Retrieval
            </Link>
            <Link
              to="/app/knowledge-base/upload"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <UploadCloud className="h-3.5 w-3.5" aria-hidden="true" />
              Upload Document
            </Link>
            <Link
              to="/app/knowledge-base/analytics"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
              Analytics
            </Link>
            <Link
              to="/app/knowledge-base/create"
              className="btn-primary inline-flex min-h-[36px] items-center gap-1.5 text-xs"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Create Knowledge Base
            </Link>
          </>
        }
      />

      {notice ? (
        <div
          role={notice.ok ? 'status' : 'alert'}
          className={`rounded-2xl border px-4 py-3 text-xs font-semibold ${
            notice.ok
              ? 'border-success/30 bg-success-soft text-success'
              : 'border-coral-deep/35 bg-coral-soft/60 text-coral-ink'
          }`}
        >
          {notice.text}
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-9">
        <KnowledgeKPICard
          label="Knowledge Bases"
          value={kpis.totalKnowledgeBases}
          icon={<BookOpen className="h-3.5 w-3.5" aria-hidden="true" />}
        />
        <KnowledgeKPICard
          label="Documents"
          value={kpis.totalDocuments}
          icon={<FileText className="h-3.5 w-3.5" aria-hidden="true" />}
        />
        <KnowledgeKPICard
          label="Published"
          value={kpis.publishedDocuments}
          icon={<CheckCircle2 className="h-3.5 w-3.5 text-success" aria-hidden="true" />}
        />
        <KnowledgeKPICard
          label="Awaiting Review"
          value={kpis.awaitingReviewDocuments}
          icon={<Clock className="h-3.5 w-3.5 text-coral-deep" aria-hidden="true" />}
          accent={kpis.awaitingReviewDocuments > 0}
        />
        <KnowledgeKPICard
          label="Indexed (Sim)"
          value={kpis.indexedDocuments}
          icon={<Activity className="h-3.5 w-3.5" aria-hidden="true" />}
        />
        <KnowledgeKPICard
          label="Failed Jobs"
          value={kpis.failedProcessingDocuments}
          icon={<XCircle className="h-3.5 w-3.5 text-coral-deep" aria-hidden="true" />}
          accent={kpis.failedProcessingDocuments > 0}
        />
        <KnowledgeKPICard
          label="Agents Linked"
          value={kpis.connectedAgentsCount}
          icon={<Bot className="h-3.5 w-3.5" aria-hidden="true" />}
        />
        <KnowledgeKPICard
          label="Queries (Sim)"
          value={kpis.simulatedRetrievalRequests}
          icon={<FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />}
        />
        <KnowledgeKPICard
          label="Needs Update"
          value={kpis.documentsRequiringUpdates}
          icon={<AlertTriangle className="h-3.5 w-3.5 text-coral-deep" aria-hidden="true" />}
          accent={kpis.documentsRequiringUpdates > 0}
        />
      </div>

      <section className="fv-card flex flex-wrap items-center justify-between gap-3 p-4 text-xs">
        <div className="flex flex-1 flex-wrap gap-2.5">
          <input
            type="search"
            aria-label="Search knowledge collections"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search collections, IDs, owners..."
            className="min-w-[220px] flex-1 rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          />

          <select
            aria-label="Filter collections by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'All' | KnowledgeCategory)}
            className="rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 font-semibold text-navy"
          >
            <option value="All">All Categories</option>
            {KNOWLEDGE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter collections by publication status"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'All' | KnowledgeCollectionPublicationStatus)
            }
            className="rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 font-semibold text-navy"
          >
            <option value="All">All Statuses</option>
            <option value="Published">Published</option>
            <option value="Draft">Draft</option>
            <option value="Archived">Archived</option>
          </select>
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-navy/15 bg-frost p-1">
          <button
            type="button"
            aria-label="Grid view"
            onClick={() => setViewMode('grid')}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold ${
              viewMode === 'grid' ? 'bg-navy text-frost' : 'text-navy-muted'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
            Grid
          </button>
          <button
            type="button"
            aria-label="Table view"
            onClick={() => setViewMode('table')}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold ${
              viewMode === 'table' ? 'bg-navy text-frost' : 'text-navy-muted'
            }`}
          >
            <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
            Table
          </button>
        </div>
      </section>

      {filteredKbs.length === 0 ? (
        <EmptyState
          title="No matching Knowledge Bases"
          description="Adjust your filters or create a new simulated Knowledge Base collection."
        />
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredKbs.map((kb) => {
            const kbDocs = wsDocs.filter((d) => d.knowledgeBaseId === kb.id);
            const pubCount = kbDocs.filter((d) => d.publicationStatus === 'Published').length;
            const chunkCount = wsChunks.filter((c) => c.knowledgeBaseId === kb.id).length;
            return (
              <KnowledgeBaseCard
                key={kb.id}
                kb={kb}
                documentCount={kbDocs.length}
                publishedCount={pubCount}
                chunkCount={chunkCount}
                onDuplicate={(id) => {
                  const copy = duplicateKnowledgeBase(id);
                  if (copy) {
                    setNotice({
                      ok: true,
                      text: `Duplicated into editable Draft ${copy.name} (${copy.id}).`,
                    });
                  }
                }}
                onArchiveClick={setArchiveTarget}
              />
            );
          })}
        </div>
      ) : (
        <KnowledgeBaseTable
          collections={filteredKbs}
          documents={wsDocs}
          chunks={wsChunks}
          onDuplicate={(id) => {
            const copy = duplicateKnowledgeBase(id);
            if (copy) {
              setNotice({
                ok: true,
                text: `Duplicated into editable Draft ${copy.name} (${copy.id}).`,
              });
            }
          }}
          onArchiveClick={setArchiveTarget}
        />
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="fv-card space-y-3 p-5 text-xs">
          <strong className="font-display text-base font-semibold text-navy">
            Recent Document Governance Activity
          </strong>
          <ul className="space-y-2">
            {wsDocs.slice(0, 5).map((doc) => (
              <li
                key={doc.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-navy/10 bg-frost/60 p-2.5"
              >
                <div className="min-w-0">
                  <Link
                    to={`/app/knowledge-base/documents/${doc.id}`}
                    className="block truncate font-semibold text-navy hover:text-coral-deep"
                  >
                    {doc.name}
                  </Link>
                  <span className="text-[11px] text-navy-muted">
                    {doc.currentVersionNumber} · Updated {doc.lastModifiedDate}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <StatusBadge
                    tone={
                      doc.processingStatus === 'Failed'
                        ? 'coral'
                        : doc.processingStatus === 'Ready'
                          ? 'success'
                          : 'powder'
                    }
                  >
                    {doc.processingStatus}
                  </StatusBadge>
                  <StatusBadge tone={doc.publicationStatus === 'Published' ? 'success' : 'powder'}>
                    {doc.publicationStatus}
                  </StatusBadge>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="fv-card space-y-3 p-5 text-xs">
          <strong className="font-display text-base font-semibold text-navy">
            Simulated Processing Pipeline Overview
          </strong>
          <div className="space-y-2">
            {(
              [
                'Ready',
                'Extracting',
                'Chunking',
                'Embedding',
                'Indexing',
                'Pending',
                'Failed',
              ] as const
            ).map((st) => {
              const count = wsDocs.filter((d) => d.processingStatus === st).length;
              const pct = wsDocs.length > 0 ? Math.round((count / wsDocs.length) * 100) : 0;
              return (
                <div key={st} className="space-y-1">
                  <div className="flex justify-between font-semibold text-navy">
                    <span>{st}</span>
                    <span>
                      {count} doc(s) ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-frost">
                    <div
                      className={`h-full rounded-full ${st === 'Failed' ? 'bg-coral' : st === 'Ready' ? 'bg-success' : 'bg-navy'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <Dialog open={Boolean(archiveTarget)} onOpenChange={(o) => !o && setArchiveTarget(null)}>
        <DialogContent>
          <DialogTitle>Archive Knowledge Base Collection?</DialogTitle>
          <DialogDescription>
            Archiving "{archiveTarget?.name}" ({archiveTarget?.id}) marks it inactive in this
            simulated workspace. Collections actively connected to non-archived Voice Agents are
            blocked until detached.
          </DialogDescription>
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setArchiveTarget(null)}
              className="rounded-xl border border-navy/15 px-3 py-1.5 text-xs font-semibold text-navy"
            >
              Cancel
            </button>
            <button type="button" onClick={confirmArchive} className="btn-primary text-xs">
              Confirm Archive
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
