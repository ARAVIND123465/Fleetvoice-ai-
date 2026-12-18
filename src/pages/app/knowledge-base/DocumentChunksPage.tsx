import { useMemo, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth.store';
import { useKnowledgeBaseStore } from '@/stores/knowledgeBase.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { DocumentChunkViewer } from '@/components/knowledge-base/chunks/DocumentChunkViewer';

export default function DocumentChunksPage(): JSX.Element {
  const { documentId } = useParams<{ documentId: string }>();
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const actorName = useAuthStore((s) => s.user.fullName);
  const allDocs = useKnowledgeBaseStore((s) => s.documents);
  const allChunks = useKnowledgeBaseStore((s) => s.chunks);
  const toggleChunkExcludedInDraft = useKnowledgeBaseStore((s) => s.toggleChunkExcludedInDraft);
  const [draftNotice, setDraftNotice] = useState<string | null>(null);

  const doc = allDocs.find((d) => d.id === documentId && d.workspaceId === activeWorkspace.id);
  const chunks = useMemo(
    () => (doc ? allChunks.filter((c) => c.documentId === doc.id) : []),
    [allChunks, doc],
  );

  if (!doc) {
    return (
      <PageContainer>
        <EmptyState
          title="Document chunks unavailable"
          description="Select an existing document from the Knowledge Base."
          action={
            <Link to="/app/knowledge-base" className="btn-primary text-xs">
              Back to Knowledge Base
            </Link>
          }
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer className="max-w-[1280px] space-y-6">
      <PageHeader
        eyebrow={`${doc.id} · ${doc.currentVersionNumber} · Simulated Chunk Inspector`}
        title={`Document Chunks — ${doc.name}`}
        description="Inspect text segments, estimated character-ratio tokens, and metadata. Excluding chunks from a Published document creates a new editable Draft revision."
        badgeLabel={`${chunks.length} Chunks`}
        badgeTone="powder"
        actions={
          <Link
            to={`/app/knowledge-base/documents/${doc.id}`}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Document Detail
          </Link>
        }
      />

      {draftNotice ? (
        <div
          role="status"
          className="rounded-2xl border border-powder-deep/35 bg-powder-soft/45 px-4 py-3 text-xs font-semibold text-navy"
        >
          {draftNotice}
        </div>
      ) : null}

      <DocumentChunkViewer
        chunks={chunks}
        showDocumentFilter={false}
        onToggleExcludeChunk={(chunkId) => {
          const res = toggleChunkExcludedInDraft(chunkId, actorName);
          if (res.createdNewDraft) {
            setDraftNotice(
              `Published snapshot kept immutable. Created Draft ${res.newVersion ?? ''} with updated chunk state.`,
            );
          } else {
            setDraftNotice(`Updated draft inclusion state for chunk ${chunkId}.`);
          }
        }}
      />
    </PageContainer>
  );
}
