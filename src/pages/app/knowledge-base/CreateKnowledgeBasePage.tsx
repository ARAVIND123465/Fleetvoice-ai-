import { useMemo } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth.store';
import { useKnowledgeBaseStore } from '@/stores/knowledgeBase.store';
import { useVoiceAgentsStore } from '@/stores/voiceAgents.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { KnowledgeBaseCreationWizard } from '@/components/knowledge-base/collections/KnowledgeBaseCreationWizard';

export default function CreateKnowledgeBasePage(): JSX.Element {
  const navigate = useNavigate();
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const defaultOwner = useAuthStore((s) => s.user.fullName);
  const allAgents = useVoiceAgentsStore((s) => s.agents);
  const createKnowledgeBase = useKnowledgeBaseStore((s) => s.createKnowledgeBase);

  const wsAgents = useMemo(
    () => allAgents.filter((a) => a.workspaceId === activeWorkspace.id),
    [allAgents, activeWorkspace.id],
  );

  return (
    <PageContainer className="max-w-[1100px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Guided Collection Setup`}
        title="Create Knowledge Base"
        description="Configure operational knowledge categories, supported languages, review mandates, and mock Voice Agent scoping."
        badgeLabel="Frontend Simulation"
        badgeTone="powder"
        actions={
          <Link
            to="/app/knowledge-base"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All Knowledge Bases
          </Link>
        }
      />

      <KnowledgeBaseCreationWizard
        defaultOwner={defaultOwner}
        availableAgents={wsAgents}
        onCreateCollection={(values) => {
          const created = createKnowledgeBase(activeWorkspace.id, values);
          navigate(`/app/knowledge-base/${created.id}`);
        }}
      />
    </PageContainer>
  );
}
