import { useMemo } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useKnowledgeBaseStore } from '@/stores/knowledgeBase.store';
import { useVoiceAgentsStore } from '@/stores/voiceAgents.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { AgentKnowledgeMappingPanel } from '@/components/knowledge-base/agents/AgentKnowledgeMappingPanel';

export default function AgentKnowledgeMappingPage(): JSX.Element {
  const { knowledgeBaseId } = useParams<{ knowledgeBaseId: string }>();
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const allKbs = useKnowledgeBaseStore((s) => s.knowledgeBases);
  const mappings = useKnowledgeBaseStore((s) => s.agentMappings);
  const upsertAgentMapping = useKnowledgeBaseStore((s) => s.upsertAgentMapping);
  const allAgents = useVoiceAgentsStore((s) => s.agents);

  const kb = allKbs.find((k) => k.id === knowledgeBaseId && k.workspaceId === activeWorkspace.id);
  const wsKbs = useMemo(
    () =>
      allKbs.filter(
        (k) => k.workspaceId === activeWorkspace.id && k.publicationStatus !== 'Archived',
      ),
    [allKbs, activeWorkspace.id],
  );
  const wsAgents = useMemo(
    () => allAgents.filter((a) => a.workspaceId === activeWorkspace.id),
    [allAgents, activeWorkspace.id],
  );

  if (!kb) {
    return (
      <PageContainer>
        <EmptyState
          title="Agent mapping unavailable"
          description="Select an existing Knowledge Base in the active workspace."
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
    <PageContainer className="max-w-[1280px] space-y-6">
      <PageHeader
        eyebrow={`${kb.id} · Voice Agent Access Scopes`}
        title={`Agent Connections — ${kb.name}`}
        description="Assign which Voice Agents may access this Knowledge Base, enforce category restrictions, and keep unpublished drafts isolated."
        badgeLabel="Published-Only Enforced"
        badgeTone="success"
        actions={
          <Link
            to={`/app/knowledge-base/${kb.id}`}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Collection Overview
          </Link>
        }
      />

      <AgentKnowledgeMappingPanel
        agents={wsAgents}
        knowledgeBases={wsKbs}
        mappings={mappings}
        initialSelectedAgentId={kb.connectedAgentIds[0] ?? wsAgents[0]?.id}
        onSaveMapping={upsertAgentMapping}
      />
    </PageContainer>
  );
}
