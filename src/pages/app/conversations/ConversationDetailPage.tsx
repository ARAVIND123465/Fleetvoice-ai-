import { useMemo, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { sanitizeToolExecutionForDisplay } from '@/services/mockConversation.service';
import { useConversationsStore } from '@/stores/conversations.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { ConversationNotes } from '@/components/conversations/escalation/ConversationNotes';
import { EscalationPanel } from '@/components/conversations/escalation/EscalationPanel';
import { CallDurationTimer } from '@/components/conversations/live/CallDurationTimer';
import { CallStatusBadge } from '@/components/conversations/live/CallStatusBadge';
import { RecordingPlayer } from '@/components/conversations/recording/RecordingPlayer';
import { QualityReviewForm } from '@/components/conversations/quality/QualityReviewForm';
import { ConversationSummary } from '@/components/conversations/summaries/ConversationSummary';
import { TranscriptViewer } from '@/components/conversations/transcript/TranscriptViewer';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { buttonVariants } from '@/components/ui/buttonVariants';
import { ToolExecutionInspector } from '@/components/voice-agents/playground/ToolExecutionInspector';
import { cn } from '@/lib/utils';

type DetailTabId = 'overview' | 'tools' | 'escalation' | 'notes' | 'quality';

export default function ConversationDetailPage(): JSX.Element {
  const { conversationId } = useParams<{ conversationId: string }>();
  const navigate = useNavigate();
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const allCalls = useConversationsStore((s) => s.calls);

  const workspaceCalls = useMemo(
    () => allCalls.filter((c) => c.workspaceId === activeWorkspace.id),
    [allCalls, activeWorkspace.id],
  );
  const currentIdx = workspaceCalls.findIndex((c) => c.id === conversationId);
  const call =
    (currentIdx >= 0 ? workspaceCalls[currentIdx] : undefined) ??
    allCalls.find((c) => c.id === conversationId);

  const [activeTab, setActiveTab] = useState<DetailTabId>('overview');
  const [syncSeconds, setSyncSeconds] = useState<number | null>(null);

  if (!call) {
    return (
      <PageContainer>
        <EmptyState
          title="Conversation record not found"
          description="Select an existing simulated conversation from Conversation History."
          action={
            <Link to="/app/conversations" className="btn-primary text-xs">
              Back to History
            </Link>
          }
        />
      </PageContainer>
    );
  }

  const prevCall = currentIdx > 0 ? workspaceCalls[currentIdx - 1] : null;
  const nextCall =
    currentIdx >= 0 && currentIdx < workspaceCalls.length - 1
      ? workspaceCalls[currentIdx + 1]
      : null;

  const sanitizedTools = call.toolExecutions.map(sanitizeToolExecutionForDisplay);

  return (
    <PageContainer className="max-w-[1360px]">
      <PageHeader
        eyebrow={`Conversation Review · ${call.id}`}
        title={`${call.callerName} · ${call.purpose}`}
        description={`${call.agentName} · ${call.language} (${call.direction}) · Vehicle ${call.relatedVehicleReg}`}
        badgeLabel={call.resolutionOutcome}
        badgeTone={call.resolutionOutcome === 'Resolved by AI' ? 'success' : 'coral'}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/app/conversations"
              className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'gap-1.5')}
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              History
            </Link>
            <button
              type="button"
              disabled={!prevCall}
              aria-label="Previous conversation"
              onClick={() => prevCall && navigate(`/app/conversations/${prevCall.id}`)}
              className={cn(
                buttonVariants({ variant: 'outline', size: 'sm' }),
                'gap-1 disabled:opacity-45',
              )}
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Prev
            </button>
            <button
              type="button"
              disabled={!nextCall}
              aria-label="Next conversation"
              onClick={() => nextCall && navigate(`/app/conversations/${nextCall.id}`)}
              className={cn(
                buttonVariants({ variant: 'outline', size: 'sm' }),
                'gap-1 disabled:opacity-45',
              )}
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        }
      />

      {/* Quick Metadata Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
        <div className="fv-card p-3.5">
          <span className="block text-[10px] font-bold uppercase text-navy-muted">Status</span>
          <div className="mt-1">
            <CallStatusBadge status={call.status} />
          </div>
        </div>
        <div className="fv-card p-3.5">
          <span className="block text-[10px] font-bold uppercase text-navy-muted">Duration</span>
          <div className="mt-1 text-navy">
            <CallDurationTimer seconds={call.durationSec} />
          </div>
        </div>
        <div className="fv-card p-3.5">
          <span className="block text-[10px] font-bold uppercase text-navy-muted">Shipment</span>
          <Link
            to="/app/shipments"
            className="mt-1 block font-mono text-xs font-bold text-navy hover:underline"
          >
            {call.relatedShipmentId}
          </Link>
        </div>
        <div className="fv-card p-3.5">
          <span className="block text-[10px] font-bold uppercase text-navy-muted">Incident</span>
          <span className="mt-1 block font-mono text-xs font-bold text-navy">
            {call.relatedIncidentId ?? 'None'}
          </span>
        </div>
        <div className="fv-card p-3.5">
          <span className="block text-[10px] font-bold uppercase text-navy-muted">Sim Latency</span>
          <strong className="mt-1 block font-mono text-xs text-navy">
            {call.metadata.simulatedLatencyMs}ms
          </strong>
        </div>
        <div className="fv-card p-3.5">
          <span className="block text-[10px] font-bold uppercase text-navy-muted">Region</span>
          <span className="mt-1 block truncate text-xs font-semibold text-navy">
            {call.metadata.regionLabel}
          </span>
        </div>
      </div>

      {/* Main Workspace Tabs */}
      <div className="fv-card space-y-5 p-5">
        <div
          role="tablist"
          aria-label="Conversation review sections"
          className="flex flex-wrap gap-1.5 border-b border-navy/10 pb-3"
        >
          {[
            { id: 'overview' as const, label: 'Overview, Recording & Transcript' },
            { id: 'tools' as const, label: `Tool History (${sanitizedTools.length})` },
            { id: 'escalation' as const, label: 'Human Takeover & Escalation' },
            { id: 'notes' as const, label: `Internal Notes (${call.notes.length})` },
            { id: 'quality' as const, label: 'Quality Review' },
          ].map((tab) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'min-h-[34px] rounded-full border px-3.5 text-xs font-semibold transition-colors',
                  selected
                    ? 'border-navy bg-navy text-frost'
                    : 'border-navy/15 bg-frost text-navy-muted hover:text-navy',
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {activeTab === 'overview' ? (
          <div className="space-y-5">
            <RecordingPlayer recording={call.recording} onTimeUpdate={setSyncSeconds} />

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <div className="space-y-2">
                <h2 className="font-display text-lg font-semibold text-navy">
                  Multilingual Transcript
                </h2>
                <TranscriptViewer
                  entries={call.transcript}
                  highlightedSeconds={syncSeconds}
                  darkSurface={false}
                />
              </div>

              <div>
                <ConversationSummary summary={call.summary} />
              </div>
            </div>
          </div>
        ) : null}

        {activeTab === 'tools' ? (
          <div className="space-y-3">
            <p className="text-xs text-navy-muted">
              Simulated tool execution audit log. Sensitive fields such as driver verification PINs
              are automatically masked.
            </p>
            {sanitizedTools.length === 0 ? (
              <p className="rounded-xl border border-dashed border-navy/15 bg-frost/60 p-6 text-center text-xs text-navy-muted">
                No business tool executions were invoked during this conversation.
              </p>
            ) : (
              <div className="space-y-2.5 rounded-2xl bg-navy p-4">
                {sanitizedTools.map((te) => (
                  <ToolExecutionInspector key={te.id} execution={te} />
                ))}
              </div>
            )}
          </div>
        ) : null}

        {activeTab === 'escalation' ? <EscalationPanel call={call} /> : null}
        {activeTab === 'notes' ? <ConversationNotes callId={call.id} notes={call.notes} /> : null}
        {activeTab === 'quality' ? (
          <QualityReviewForm conversationId={call.id} workspaceId={call.workspaceId} />
        ) : null}
      </div>
    </PageContainer>
  );
}
