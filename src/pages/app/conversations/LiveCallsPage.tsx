import { BarChart3, History, Megaphone, Mic } from 'lucide-react';
import { Link } from 'react-router-dom';
import { FRONTEND_ENV } from '@/config/env';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { LiveCallDashboard } from '@/components/conversations/live/LiveCallDashboard';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { buttonVariants } from '@/components/ui/buttonVariants';
import { cn } from '@/lib/utils';

export default function LiveCallsPage(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());

  return (
    <PageContainer className="max-w-[1400px]">
      <PageHeader
        eyebrow={`Voice Intelligence · ${activeWorkspace.workspaceName}`}
        title="Live Calls"
        description="Real-time-style voice operations workspace for monitoring simulated calls, transcripts, tool runs, and human takeover requests."
        badgeLabel="Simulation Mode"
        badgeTone="coral"
        actions={
          <>
            {FRONTEND_ENV.liveVoiceLabEnabled ? (
              <Link
                to="/app/voice-ai"
                className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'gap-1.5')}
              >
                <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                Live Voice Lab
              </Link>
            ) : null}
            <Link
              to="/app/conversations"
              className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'gap-1.5')}
            >
              <History className="h-3.5 w-3.5" aria-hidden="true" />
              Conversation History
            </Link>
            <Link
              to="/app/conversations/analytics"
              className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'gap-1.5')}
            >
              <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
              Analytics
            </Link>
            <Link
              to="/app/conversations/campaigns"
              className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'gap-1.5')}
            >
              <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
              Campaigns
            </Link>
          </>
        }
      />

      <LiveCallDashboard />
    </PageContainer>
  );
}
