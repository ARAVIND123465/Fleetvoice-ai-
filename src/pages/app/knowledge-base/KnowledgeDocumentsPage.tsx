import { lazy, Suspense, useMemo, useState } from 'react';
import { ArrowLeft, UploadCloud } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useKnowledgeBaseStore } from '@/stores/knowledgeBase.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import type { KnowledgeDocument } from '@/types/document.types';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { EmptyState } from '@/components/shared/EmptyState';
import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import {
  DocumentFilters,
  type DocumentFilterState,
} from '@/components/knowledge-base/documents/DocumentFilters';
import { DocumentTable } from '@/components/knowledge-base/documents/DocumentTable';

const DocumentPreview = lazy(() => import('@/components/knowledge-base/documents/DocumentPreview'));

const INITIAL_FILTERS: DocumentFilterState = {
  search: '',
  category: 'All',
  language: 'All',
  processingStatus: 'All',
  publicationStatus: 'All',
};

export default function KnowledgeDocumentsPage(): JSX.Element {
  const { knowledgeBaseId } = useParams<{ knowledgeBaseId: string }>();
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const allKbs = useKnowledgeBaseStore((s) => s.knowledgeBases);
  const allDocs = useKnowledgeBaseStore((s) => s.documents);

  const [filters, setFilters] = useState<DocumentFilterState>(INITIAL_FILTERS);
  const [previewDoc, setPreviewDoc] = useState<KnowledgeDocument | null>(null);

  const kb = allKbs.find((k) => k.id === knowledgeBaseId && k.workspaceId === activeWorkspace.id);

  const filteredDocs = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return allDocs.filter((doc) => {
      if (doc.workspaceId !== activeWorkspace.id) return false;
      if (knowledgeBaseId && doc.knowledgeBaseId !== knowledgeBaseId) return false;
      if (filters.category !== 'All' && doc.category !== filters.category) return false;
      if (filters.language !== 'All' && doc.language !== filters.language) return false;
      if (filters.processingStatus !== 'All' && doc.processingStatus !== filters.processingStatus) {
        return false;
      }
      if (
        filters.publicationStatus !== 'All' &&
        doc.publicationStatus !== filters.publicationStatus
      ) {
        return false;
      }
      if (!q) return true;
      return (
        doc.name.toLowerCase().includes(q) ||
        doc.description.toLowerCase().includes(q) ||
        doc.uploadedBy.toLowerCase().includes(q) ||
        doc.id.toLowerCase().includes(q)
      );
    });
  }, [allDocs, activeWorkspace.id, knowledgeBaseId, filters]);

  if (!kb) {
    return (
      <PageContainer>
        <EmptyState
          title="Collection documents unavailable"
          description="Select an existing Knowledge Base inside the active workspace."
          action={
            <Link to="/app/knowledge-base" className="btn-primary text-xs">
              Back to Collections
            </Link>
          }
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer className="max-w-[1440px] space-y-6">
      <PageHeader
        eyebrow={`${kb.id} · ${kb.category}`}
        title={`Documents — ${kb.name}`}
        description="Technical processing states are tracked separately from policy review & publication status."
        badgeLabel={`${filteredDocs.length} Documents`}
        badgeTone="powder"
        actions={
          <>
            <Link
              to={`/app/knowledge-base/${kb.id}`}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Overview
            </Link>
            <Link
              to="/app/knowledge-base/upload"
              className="btn-primary inline-flex min-h-[36px] items-center gap-1.5 text-xs"
            >
              <UploadCloud className="h-3.5 w-3.5" aria-hidden="true" />
              Upload Source
            </Link>
          </>
        }
      />

      <DocumentFilters value={filters} onChange={setFilters} />

      {filteredDocs.length === 0 ? (
        <EmptyState
          title="No matching documents"
          description="Upload a demonstration file or adjust filter criteria."
        />
      ) : (
        <DocumentTable
          documents={filteredDocs}
          knowledgeBases={allKbs}
          onQuickPreview={setPreviewDoc}
        />
      )}

      <Dialog open={Boolean(previewDoc)} onOpenChange={(o) => !o && setPreviewDoc(null)}>
        <DialogContent className="max-w-3xl">
          <DialogTitle>{previewDoc?.name ?? 'Document Preview'}</DialogTitle>
          <DialogDescription>
            Bundled fictional SOP &amp; demonstration excerpt preview
          </DialogDescription>
          {previewDoc ? (
            <Suspense fallback={<LoadingSkeleton />}>
              <DocumentPreview document={previewDoc} />
            </Suspense>
          ) : null}
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}
