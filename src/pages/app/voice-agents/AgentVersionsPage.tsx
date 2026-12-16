import { ArrowLeft, Edit3 } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useVoiceAgentsStore } from '@/stores/voiceAgents.store';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { buttonVariants } from '@/components/ui/buttonVariants';
import { VersionHistory } from '@/components/voice-agents/versions/VersionHistory';
import { cn } from '@/lib/utils';

export default function AgentVersionsPage(): JSX.Element {
  const { agentId } = useParams<{ agentId: string }>();
  const agent = useVoiceAgentsStore((s) => s.agents.find((a) => a.id === agentId));

  if (!agent) {
    return (
      <PageContainer>
        <EmptyState
          title="Voice agent not found"
          description="Select a valid voice agent to inspect version snapshots."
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
    <PageContainer className="max-w-[1160px]">
      <PageHeader
        eyebrow="Simulated Version Control"
        title={`Version History · ${agent.name}`}
        description="Inspect immutable published snapshots, compare configuration revisions, or restore a previous version into an editable draft."
        badgeLabel={agent.draftVersionNumber}
        badgeTone="powder"
        actions={
          <>
            <Link
              to="/app/voice-agents"
              className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'gap-1.5')}
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              All Agents
            </Link>
            <Link to={`/app/voice-agents/${agent.id}`} className="btn-primary gap-1.5 text-xs">
              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
              Open Editor
            </Link>
          </>
        }
      />

      <div className="fv-card p-5">
        <VersionHistory agent={agent} />
      </div>
    </PageContainer>
  );
}
