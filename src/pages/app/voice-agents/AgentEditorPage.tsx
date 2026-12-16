import { ArrowLeft, BarChart3, History, Play } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useVoiceAgentsStore } from '@/stores/voiceAgents.store';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { buttonVariants } from '@/components/ui/buttonVariants';
import { AgentEditor } from '@/components/voice-agents/editor/AgentEditor';
import { cn } from '@/lib/utils';

export default function AgentEditorPage(): JSX.Element {
  const { agentId } = useParams<{ agentId: string }>();
  const agent = useVoiceAgentsStore((s) => s.agents.find((a) => a.id === agentId));

  if (!agent) {
    return (
      <PageContainer>
        <EmptyState
          title="Voice agent not found"
          description="The requested simulated voice agent does not exist or its draft was removed."
          action={
            <Link to="/app/voice-agents" className="btn-primary text-xs">
              Return to Voice Agent Studio
            </Link>
          }
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer className="max-w-[1400px]">
      <PageHeader
        eyebrow={`Agent Configuration · ${agent.category}`}
        title={agent.name}
        description={agent.description}
        actions={
          <>
            <Link
              to="/app/voice-agents"
              className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'gap-1.5')}
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              All Agents
            </Link>
            <Link
              to={`/app/voice-agents/${agent.id}/versions`}
              className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'gap-1.5')}
            >
              <History className="h-3.5 w-3.5" aria-hidden="true" />
              Versions
            </Link>
            <Link
              to={`/app/voice-agents/${agent.id}/analytics`}
              className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'gap-1.5')}
            >
              <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
              Analytics
            </Link>
            <Link to={`/app/voice-agents/${agent.id}/test`} className="btn-primary gap-1.5 text-xs">
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              Full Playground
            </Link>
          </>
        }
      />

      <AgentEditor agent={agent} />
    </PageContainer>
  );
}
