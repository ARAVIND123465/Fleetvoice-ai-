import { useMemo } from 'react';
import { ArrowLeft, Edit3, Mic } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FRONTEND_ENV } from '@/config/env';
import { useVoiceAgentsStore } from '@/stores/voiceAgents.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { buttonVariants } from '@/components/ui/buttonVariants';
import { TestingPlayground } from '@/components/voice-agents/playground/TestingPlayground';
import { cn } from '@/lib/utils';

export default function AgentTestPage(): JSX.Element {
  const { agentId } = useParams<{ agentId: string }>();
  const navigate = useNavigate();
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const allStoredAgents = useVoiceAgentsStore((s) => s.agents);
  const workspaceAgents = useMemo(
    () => allStoredAgents.filter((a) => a.workspaceId === activeWorkspace.id),
    [allStoredAgents, activeWorkspace.id],
  );
  const agent = allStoredAgents.find((a) => a.id === agentId);

  if (!agent) {
    return (
      <PageContainer>
        <EmptyState
          title="Voice agent not found"
          description="Select an existing voice agent in your workspace to launch the testing playground."
          action={
            <Link to="/app/voice-agents" className="btn-primary text-xs">
              Back to Voice Agent Studio
            </Link>
          }
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer className="max-w-[1320px]">
      <PageHeader
        eyebrow={`Testing Playground · ${agent.category}`}
        title={`Test: ${agent.name}`}
        description="Simulate deterministic voice scenarios, inspect tool payloads, and verify safety approval gates."
        badgeLabel="Simulated Playground"
        badgeTone="coral"
        actions={
          <>
            <Link
              to="/app/voice-agents"
              className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'gap-1.5')}
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              All Agents
            </Link>
            {FRONTEND_ENV.liveVoiceLabEnabled ? (
              <Link
                to="/app/voice-ai"
                className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'gap-1.5')}
              >
                <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                Live Voice Lab (Beta)
              </Link>
            ) : null}
            <Link to={`/app/voice-agents/${agent.id}`} className="btn-primary gap-1.5 text-xs">
              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
              Edit Configuration
            </Link>
          </>
        }
      />

      <TestingPlayground
        agents={workspaceAgents.length > 0 ? workspaceAgents : [agent]}
        initialAgent={agent}
        onSelectAgent={(nextId) => navigate(`/app/voice-agents/${nextId}/test`)}
      />
    </PageContainer>
  );
}
