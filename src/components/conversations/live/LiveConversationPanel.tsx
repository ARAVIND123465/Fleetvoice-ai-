import { useState, type FormEvent } from 'react';
import { ExternalLink, Pause, PhoneOff, Play, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { sanitizeToolExecutionForDisplay } from '@/services/mockConversation.service';
import { useAuthStore } from '@/stores/auth.store';
import { useConversationsStore } from '@/stores/conversations.store';
import type { VoiceCall } from '@/types/call.types';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { TranscriptViewer } from '@/components/conversations/transcript/TranscriptViewer';
import { ToolExecutionInspector } from '@/components/voice-agents/playground/ToolExecutionInspector';
import { VoiceWaveform } from '@/components/voice-agents/playground/VoiceWaveform';
import { HumanTakeoverDialog } from '@/components/conversations/escalation/HumanTakeoverDialog';
import { CallDurationTimer } from './CallDurationTimer';
import { CallStatusBadge } from './CallStatusBadge';

interface LiveConversationPanelProps {
  call: VoiceCall | null;
}

export function LiveConversationPanel({ call }: LiveConversationPanelProps): JSX.Element {
  const operatorName = useAuthStore((s) => s.user.fullName);
  const operatorRole = useAuthStore((s) => s.user.role);

  const simulationStatus = useConversationsStore((s) => s.simulationStatus);
  const startSimulation = useConversationsStore((s) => s.startSimulation);
  const pauseSimulation = useConversationsStore((s) => s.pauseSimulation);
  const endSimulatedCall = useConversationsStore((s) => s.endSimulatedCall);
  const requestHumanTakeover = useConversationsStore((s) => s.requestHumanTakeover);
  const addInternalNote = useConversationsStore((s) => s.addInternalNote);

  const [takeoverModalOpen, setTakeoverModalOpen] = useState(false);
  const [quickNote, setQuickNote] = useState('');

  if (!call) {
    return (
      <div className="dark-surface rounded-card border border-navy bg-navy p-8 text-center text-frost">
        <h2 className="font-display text-xl font-semibold">No Call Selected</h2>
        <p className="mt-1 text-xs text-powder">
          Select an active call on the left or launch a simulated demo call.
        </p>
      </div>
    );
  }

  const isLiveWaveform =
    simulationStatus === 'running' &&
    (call.status === 'Connected' || call.status === 'In progress' || call.status === 'Ringing');
  const sanitizedTools = call.toolExecutions.map(sanitizeToolExecutionForDisplay);

  const handleQuickNote = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (!quickNote.trim()) return;
    addInternalNote(call.id, operatorName, operatorRole, quickNote);
    setQuickNote('');
  };

  return (
    <div className="dark-surface space-y-4 rounded-card border border-navy bg-navy p-5 text-frost shadow-xl">
      {/* Header Metadata */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-frost/15 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge tone="coral">Simulated Monitor</StatusBadge>
            <CallStatusBadge status={call.status} />
            <span className="rounded-full border border-frost/20 px-2.5 py-0.5 text-[11px] font-semibold text-powder">
              {call.language}
            </span>
          </div>
          <h2 className="mt-2 font-display text-xl font-semibold text-frost">
            {call.callerName} · {call.callerRole}
          </h2>
          <p className="text-xs text-powder">
            {call.agentName} · {call.purpose} ({call.direction})
          </p>
        </div>

        <div className="flex flex-col items-end gap-1.5 text-frost">
          <CallDurationTimer seconds={call.durationSec} labelPrefix="Duration " />
          <span className="text-[11px] text-powder">
            Sim Latency: {call.metadata.simulatedLatencyMs}ms
          </span>
        </div>
      </div>

      {/* Waveform + Controls */}
      <div className="space-y-3 rounded-2xl border border-frost/15 bg-surface/5 p-3.5">
        <VoiceWaveform active={isLiveWaveform} />

        <div className="flex flex-wrap items-center gap-2">
          {simulationStatus !== 'running' ? (
            <button
              type="button"
              onClick={startSimulation}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-xl bg-powder px-3 text-xs font-bold text-navy"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              Resume Sim
            </button>
          ) : (
            <button
              type="button"
              onClick={pauseSimulation}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-xl bg-powder px-3 text-xs font-bold text-navy"
            >
              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              Pause Sim
            </button>
          )}

          <button
            type="button"
            onClick={() => setTakeoverModalOpen(true)}
            className="inline-flex min-h-[34px] items-center gap-1 rounded-xl bg-coral px-3 text-xs font-bold text-navy hover:bg-coral-deep hover:text-frost"
          >
            <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
            Request Human Takeover
          </button>

          <button
            type="button"
            onClick={() => endSimulatedCall(call.id)}
            className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-coral/40 px-3 text-xs font-semibold text-coral hover:bg-coral/15"
          >
            <PhoneOff className="h-3.5 w-3.5" aria-hidden="true" />
            End Simulated Call
          </button>

          <Link
            to="/app/shipments"
            className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-frost/20 px-2.5 text-[11px] font-semibold text-powder hover:text-frost"
          >
            <span>Shipment {call.relatedShipmentId}</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </Link>

          {call.relatedIncidentId ? (
            <Link
              to="/app/incidents"
              className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-frost/20 px-2.5 text-[11px] font-semibold text-powder hover:text-frost"
            >
              <span>Incident {call.relatedIncidentId}</span>
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </Link>
          ) : null}
        </div>
      </div>

      {/* Context + Approval Banner */}
      <div className="grid grid-cols-1 gap-2 rounded-xl border border-frost/15 bg-surface/5 p-3 text-xs sm:grid-cols-2">
        <div>
          <span className="block text-[10px] font-bold uppercase text-powder">
            Operational Context
          </span>
          <span className="font-semibold text-frost">{call.summary.mainIssue}</span>
        </div>
        <div>
          <span className="block text-[10px] font-bold uppercase text-powder">
            Human Approval &amp; Escalation State
          </span>
          <span className="font-semibold text-frost">
            {call.summary.actionsAwaitingApproval.length > 0
              ? call.summary.actionsAwaitingApproval[0]
              : `Escalation: ${call.escalation.status}`}
          </span>
        </div>
      </div>

      {/* Multilingual Transcript */}
      <div>
        <h3 className="mb-2 text-xs font-bold uppercase tracking-[0.08em] text-powder">
          Simulated Multilingual Transcript
        </h3>
        <TranscriptViewer entries={call.transcript} darkSurface={true} />
      </div>

      {/* Tool Executions Timeline (Redacted) */}
      <div>
        <h3 className="mb-2 text-xs font-bold uppercase tracking-[0.08em] text-powder">
          Simulated Business Tool Timeline (Sensitive Fields Redacted)
        </h3>
        {sanitizedTools.length === 0 ? (
          <p className="rounded-xl border border-frost/15 bg-surface/5 p-3 text-xs text-powder">
            No tool executions recorded for this call yet.
          </p>
        ) : (
          <div className="space-y-2">
            {sanitizedTools.map((te) => (
              <ToolExecutionInspector key={te.id} execution={te} />
            ))}
          </div>
        )}
      </div>

      {/* Quick Internal Note */}
      <form onSubmit={handleQuickNote} className="flex gap-2 border-t border-frost/15 pt-3">
        <input
          type="text"
          aria-label="Add internal note to call"
          value={quickNote}
          onChange={(e) => setQuickNote(e.target.value)}
          placeholder="Add simulated dispatcher note…"
          className="min-h-[36px] flex-1 rounded-xl border border-frost/20 bg-navy-mid px-3 text-xs text-frost placeholder:text-powder/60"
        />
        <button
          type="submit"
          className="min-h-[36px] rounded-xl bg-powder px-3.5 text-xs font-bold text-navy hover:bg-frost"
        >
          Save Note
        </button>
      </form>

      <HumanTakeoverDialog
        open={takeoverModalOpen}
        callId={call.id}
        callerName={call.callerName}
        actionTitle="Request Human Takeover"
        actionDescription="Flags this live simulated conversation for immediate dispatcher intervention."
        onCancel={() => setTakeoverModalOpen(false)}
        onConfirm={(reason) => {
          requestHumanTakeover(call.id, reason, operatorName);
          setTakeoverModalOpen(false);
        }}
      />
    </div>
  );
}
