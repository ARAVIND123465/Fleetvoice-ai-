import { ArrowLeft, Play } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useVoiceAgentsStore } from '@/stores/voiceAgents.store';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { buttonVariants } from '@/components/ui/buttonVariants';
import { AgentAnalyticsPanel } from '@/components/voice-agents/analytics/AgentAnalyticsPanel';
import { cn } from '@/lib/utils';

export default function AgentAnalyticsPage(): JSX.Element {
  const { agentId } = useParams<{ agentId: string }>();
  const agent = useVoiceAgentsStore((s) => s.agents.find((a) => a.id === agentId));

  if (!agent) {
    return (
      <PageContainer>
        <EmptyState
          title="Voice agent not found"
          description="Select a valid voice agent to inspect simulated test analytics."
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
    <PageContainer className="max-w-[1220px]">
      <PageHeader
        eyebrow="Simulated Agent Analytics"
        title={`Analytics · ${agent.name}`}
        description="Illustrative completion rates, simulated response latencies, tool execution success ratios, and recent test runs."
        badgeLabel="Simulated Metrics"
        badgeTone="powder"
        actions={
          <>
            <Link
              to={`/app/voice-agents/${agent.id}`}
              className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'gap-1.5')}
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to Editor
            </Link>
            <Link to={`/app/voice-agents/${agent.id}/test`} className="btn-primary gap-1.5 text-xs">
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              Run Simulated Test
            </Link>
          </>
        }
      />

      <div className="fv-card p-5">
        <AgentAnalyticsPanel agent={agent} />
      </div>
    </PageContainer>
  );
}
