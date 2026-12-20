import { useState } from 'react';
import { ArrowLeft, Bot } from 'lucide-react';
import { Link } from 'react-router-dom';
import { FRONTEND_ENV } from '@/config/env';
import { RealtimeVoiceConversation, VoiceConversation } from '@/features/voice-ai';
import { useDocumentTitle } from '@/hooks';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { buttonVariants } from '@/components/ui/buttonVariants';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';

type VoiceLabTab = 'turn-based' | 'realtime';

export default function LiveVoiceLabPage(): JSX.Element {
  useDocumentTitle('Live Voice AI Conversation');
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const [activeTab, setActiveTab] = useState<VoiceLabTab>('turn-based');

  if (!FRONTEND_ENV.liveVoiceLabEnabled) {
    return (
      <PageContainer className="max-w-[1200px]">
        <EmptyState
          title="Live Voice AI Testing Disabled"
          description="Browser voice testing is currently gated behind the development feature flag (VITE_ENABLE_LIVE_VOICE_LAB=true)."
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
    <PageContainer className="max-w-[1360px]">
      <PageHeader
        eyebrow={`Internal Testing Route · ${activeWorkspace.workspaceName}`}
        title="Live Voice AI Conversation"
        description="Test both turn-based voice uploads and real-time VAD WebSocket streaming against FastAPI (ElevenLabs + Gemini). Requires backend API keys in backend/.env."
        badgeLabel="Dev Testing Workspace"
        badgeTone="coral"
        actions={
          <>
            <Link
              to="/app/voice-agents"
              className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'gap-1.5')}
            >
              <Bot className="h-3.5 w-3.5" aria-hidden="true" />
              Voice Agent Studio
            </Link>
            <Link
              to="/app/live-calls"
              className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'gap-1.5')}
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Simulated Live Calls
            </Link>
          </>
        }
      />

      <Tabs
        value={activeTab}
        onValueChange={(val) => setActiveTab(val as VoiceLabTab)}
        className="mt-5"
      >
        <TabsList>
          <TabsTrigger value="turn-based">Turn-Based Voice (Batch)</TabsTrigger>
          <TabsTrigger value="realtime">Real-Time Voice &amp; VAD (WebSocket)</TabsTrigger>
        </TabsList>

        <TabsContent value="turn-based" className="mt-4">
          <VoiceConversation />
        </TabsContent>

        <TabsContent value="realtime" className="mt-4">
          <RealtimeVoiceConversation
            onSwitchToTurnBasedFallback={() => setActiveTab('turn-based')}
          />
        </TabsContent>
      </Tabs>
    </PageContainer>
  );
}
