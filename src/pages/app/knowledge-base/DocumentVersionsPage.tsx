import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useKnowledgeReview } from '@/hooks/useKnowledgeReview';
import { useKnowledgeBaseStore } from '@/stores/knowledgeBase.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { DocumentVersionHistory } from '@/components/knowledge-base/versions/DocumentVersionHistory';

export default function DocumentVersionsPage(): JSX.Element {
  const { documentId } = useParams<{ documentId: string }>();
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const allDocs = useKnowledgeBaseStore((s) => s.documents);
  const { restoreVersion } = useKnowledgeReview();
  const [notice, setNotice] = useState<string | null>(null);

  const doc = allDocs.find((d) => d.id === documentId && d.workspaceId === activeWorkspace.id);

  if (!doc) {
    return (
      <PageContainer>
        <EmptyState
          title="Version history unavailable"
          description="Select an existing document inside the active workspace."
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
        eyebrow={`${doc.id} · Immutable Policy Snapshots`}
        title={`Version History — ${doc.name}`}
        description="Compare text & metadata diffs across policy revisions. Historical citations stay locked to their original version snapshots."
        badgeLabel={`${doc.versions.length} Snapshots`}
        badgeTone="powder"
        actions={
          <Link
            to={`/app/knowledge-base/documents/${doc.id}`}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Document Overview
          </Link>
        }
      />

      {notice ? (
        <div
          role="status"
          className="rounded-2xl border border-success/30 bg-success-soft px-4 py-3 text-xs font-semibold text-success"
        >
          {notice}
        </div>
      ) : null}

      <DocumentVersionHistory
        versions={doc.versions}
        currentVersionNumber={doc.currentVersionNumber}
        onRestoreVersion={(verId) => {
          const res = restoreVersion(doc.id, verId);
          setNotice(
            res.ok
              ? 'Cloned selected historical version into a fresh Draft revision.'
              : (res.error ?? 'Could not restore snapshot.'),
          );
        }}
      />
    </PageContainer>
  );
}
