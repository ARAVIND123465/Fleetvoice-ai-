import { ArrowLeft } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { buttonVariants } from '@/components/ui/buttonVariants';
import { AgentCreationWizard } from '@/components/voice-agents/editor/AgentCreationWizard';
import { cn } from '@/lib/utils';

export default function CreateAgentPage(): JSX.Element {
  const [searchParams] = useSearchParams();
  const templateId = searchParams.get('template') ?? undefined;

  return (
    <PageContainer className="max-w-[1060px]">
      <PageHeader
        eyebrow="Voice Agent Studio"
        title="Create Voice Agent"
        description="Configure a new specialized logistics voice agent step by step from scratch or an immutable blueprint."
        badgeLabel="Guided Wizard"
        badgeTone="powder"
        actions={
          <Link
            to="/app/voice-agents"
            className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'gap-1.5')}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Agents
          </Link>
        }
      />

      <AgentCreationWizard initialTemplateId={templateId} />
    </PageContainer>
  );
}
