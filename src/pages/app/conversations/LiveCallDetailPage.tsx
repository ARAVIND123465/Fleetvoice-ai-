import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useCallSimulation } from '@/hooks';
import { useConversationsStore } from '@/stores/conversations.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { ConversationNotes } from '@/components/conversations/escalation/ConversationNotes';
import { EscalationPanel } from '@/components/conversations/escalation/EscalationPanel';
import { LiveConversationPanel } from '@/components/conversations/live/LiveConversationPanel';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { buttonVariants } from '@/components/ui/buttonVariants';
import { cn } from '@/lib/utils';

export default function LiveCallDetailPage(): JSX.Element {
  const { callId } = useParams<{ callId: string }>();
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  useCallSimulation(activeWorkspace.id);

  const calls = useConversationsStore((s) => s.calls);
  const call = calls.find((c) => c.id === callId);

  if (!call) {
    return (
      <PageContainer>
        <EmptyState
          title="Simulated call not found"
          description="The requested simulated call ID does not exist in the workspace session."
          action={
            <Link to="/app/live-calls" className="btn-primary text-xs">
              Return to Live Calls
            </Link>
          }
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer className="max-w-[1360px]">
      <PageHeader
        eyebrow={`Live Call Detail · ${call.id}`}
        title={`${call.callerName} · ${call.purpose}`}
        description={`${call.agentName} · Vehicle ${call.relatedVehicleReg} · Shipment ${call.relatedShipmentId}`}
        badgeLabel="Simulated Call"
        badgeTone="coral"
        actions={
          <>
            <Link
              to="/app/live-calls"
              className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'gap-1.5')}
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              All Live Calls
            </Link>
            <Link to={`/app/conversations/${call.id}`} className="btn-primary text-xs">
              Open Intelligence Review
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.2fr_1fr]">
        <LiveConversationPanel call={call} />

        <div className="space-y-5">
          <div className="fv-card p-5">
            <h2 className="mb-3 font-display text-lg font-semibold text-navy">
              Human Takeover &amp; Escalation
            </h2>
            <EscalationPanel call={call} />
          </div>

          <div className="fv-card p-5">
            <h2 className="mb-3 font-display text-lg font-semibold text-navy">Internal Notes</h2>
            <ConversationNotes callId={call.id} notes={call.notes} />
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
