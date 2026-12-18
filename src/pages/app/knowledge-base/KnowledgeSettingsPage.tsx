import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useKnowledgeBaseStore } from '@/stores/knowledgeBase.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { ChunkingConfigurationPanel } from '@/components/knowledge-base/chunks/ChunkingConfigurationPanel';
import { EmbeddingConfigurationPanel } from '@/components/knowledge-base/retrieval/EmbeddingConfigurationPanel';
import { RetrievalConfigurationPanel } from '@/components/knowledge-base/retrieval/RetrievalConfigurationPanel';
import { SecurityGovernancePanel } from '@/components/knowledge-base/retrieval/SecurityGovernancePanel';

export default function KnowledgeSettingsPage(): JSX.Element {
  const { knowledgeBaseId } = useParams<{ knowledgeBaseId: string }>();
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const allKbs = useKnowledgeBaseStore((s) => s.knowledgeBases);
  const updateKbChunkingConfig = useKnowledgeBaseStore((s) => s.updateKbChunkingConfig);
  const updateKbEmbeddingConfig = useKnowledgeBaseStore((s) => s.updateKbEmbeddingConfig);
  const updateKbRetrievalConfig = useKnowledgeBaseStore((s) => s.updateKbRetrievalConfig);

  const kb = allKbs.find((k) => k.id === knowledgeBaseId && k.workspaceId === activeWorkspace.id);

  if (!kb) {
    return (
      <PageContainer>
        <EmptyState
          title="Knowledge settings unavailable"
          description="Select an active collection inside the current workspace."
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
    <PageContainer className="max-w-[1360px] space-y-6">
      <PageHeader
        eyebrow={`${kb.id} · Simulated RAG Pipeline Settings`}
        title={`Configuration — ${kb.name}`}
        description="Tune chunk splitting, planned embedding/vector database targets, retrieval thresholds, and untrusted-content security guardrails."
        badgeLabel="Simulation Settings"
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
              to="/app/knowledge-base/playground"
              className="btn-primary inline-flex min-h-[36px] items-center text-xs"
            >
              Test in Retrieval Playground
            </Link>
          </>
        }
      />

      <ChunkingConfigurationPanel
        initialConfig={kb.chunkingConfig}
        onSaveConfig={(next) => updateKbChunkingConfig(kb.id, next)}
      />

      <RetrievalConfigurationPanel
        config={kb.retrievalConfig}
        onSave={(next) => updateKbRetrievalConfig(kb.id, next)}
      />

      <EmbeddingConfigurationPanel
        embeddingConfig={kb.embeddingConfig}
        vectorIndexConfig={kb.vectorIndexConfig}
        onSave={(emb, vec) => updateKbEmbeddingConfig(kb.id, emb, vec)}
      />

      <SecurityGovernancePanel kb={kb} />
    </PageContainer>
  );
}
