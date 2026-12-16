import { useState } from 'react';
import { AlertTriangle, Check, RotateCcw, ShieldAlert, UserPlus } from 'lucide-react';
import { useAuthStore } from '@/stores/auth.store';
import { useConversationsStore } from '@/stores/conversations.store';
import type { VoiceCall } from '@/types/call.types';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { HumanTakeoverDialog } from './HumanTakeoverDialog';

const MOCK_DISPATCHERS = ['Deepak K.', 'Meera S.', 'Ananya R.', 'Aravindhan R.'] as const;

interface EscalationPanelProps {
  call: VoiceCall;
}

export function EscalationPanel({ call }: EscalationPanelProps): JSX.Element {
  const operatorName = useAuthStore((s) => s.user.fullName);
  const requestHumanTakeover = useConversationsStore((s) => s.requestHumanTakeover);
  const acceptTakeover = useConversationsStore((s) => s.acceptTakeover);
  const assignDispatcher = useConversationsStore((s) => s.assignDispatcher);
  const markEscalated = useConversationsStore((s) => s.markEscalated);
  const returnControlToAgent = useConversationsStore((s) => s.returnControlToAgent);
  const completeSimulatedCall = useConversationsStore((s) => s.completeSimulatedCall);

  const [selectedDispatcher, setSelectedDispatcher] = useState<string>(MOCK_DISPATCHERS[0]);
  const [confirmMode, setConfirmMode] = useState<
    null | 'takeover' | 'accept' | 'escalate' | 'return' | 'complete'
  >(null);

  const dialogConfig = {
    takeover: {
      title: 'Request Simulated Human Takeover',
      desc: 'Flags this conversation as Human takeover requested for shift dispatcher pickup.',
      requiresReason: true,
    },
    accept: {
      title: 'Accept Takeover Request',
      desc: `Transfers conversation handling simulation to ${operatorName}.`,
      requiresReason: false,
    },
    escalate: {
      title: 'Mark Conversation as Escalated',
      desc: 'Marks outcome Escalated and logs reason to escalation timeline.',
      requiresReason: true,
    },
    return: {
      title: 'Return Control to Voice Agent',
      desc: 'Returns simulated call control back to the automated FleetVoice agent.',
      requiresReason: false,
    },
    complete: {
      title: 'Complete Simulated Conversation',
      desc: 'Transitions simulated status to Completed cleanly.',
      requiresReason: false,
    },
  };

  const handleConfirm = (reason: string): void => {
    if (confirmMode === 'takeover') {
      requestHumanTakeover(call.id, reason, operatorName);
    } else if (confirmMode === 'accept') {
      acceptTakeover(call.id, operatorName);
    } else if (confirmMode === 'escalate') {
      markEscalated(call.id, reason, operatorName);
    } else if (confirmMode === 'return') {
      returnControlToAgent(call.id, operatorName);
    } else if (confirmMode === 'complete') {
      completeSimulatedCall(call.id, operatorName);
    }
    setConfirmMode(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-navy/15 bg-frost/75 p-4 text-xs">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-coral-deep" aria-hidden="true" />
            <strong className="text-sm text-navy">Takeover Status: {call.escalation.status}</strong>
            <StatusBadge
              tone={
                call.escalation.status === 'Escalated' ||
                call.escalation.status === 'Takeover Requested'
                  ? 'coral'
                  : 'powder'
              }
            >
              {call.resolutionOutcome}
            </StatusBadge>
          </div>
          <p className="mt-1 text-navy-muted">
            Assigned Operator:{' '}
            <strong className="text-navy">{call.escalation.assignedOperator}</strong>
            {call.escalation.requestedAt ? ` · Requested ${call.escalation.requestedAt}` : ''}
          </p>
          {call.escalation.reason ? (
            <p className="mt-0.5 text-navy-muted">Reason: {call.escalation.reason}</p>
          ) : null}
        </div>
      </div>

      {/* Dispatcher assignment + intervention buttons */}
      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label="Assign dispatcher"
          value={selectedDispatcher}
          onChange={(e) => setSelectedDispatcher(e.target.value)}
          className="min-h-[36px] rounded-xl border border-navy/15 bg-frost px-3 text-xs font-semibold text-navy"
        >
          {MOCK_DISPATCHERS.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => assignDispatcher(call.id, selectedDispatcher)}
          className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-bold text-navy hover:bg-powder-soft"
        >
          <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
          Assign Dispatcher
        </button>

        <button
          type="button"
          onClick={() => setConfirmMode('takeover')}
          className="inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-coral-soft px-3 text-xs font-bold text-coral-ink"
        >
          Request Takeover
        </button>

        <button
          type="button"
          onClick={() => setConfirmMode('accept')}
          className="inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-navy px-3 text-xs font-semibold text-frost"
        >
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
          Accept Takeover
        </button>

        <button
          type="button"
          onClick={() => setConfirmMode('escalate')}
          className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-coral-deep/30 bg-surface px-3 text-xs font-bold text-coral-deep"
        >
          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
          Mark Escalated
        </button>

        <button
          type="button"
          onClick={() => setConfirmMode('return')}
          className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-navy/15 bg-frost px-3 text-xs font-semibold text-navy"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Return to AI
        </button>

        <button
          type="button"
          onClick={() => setConfirmMode('complete')}
          className="btn-primary min-h-[36px] px-3.5 py-1.5 text-xs"
        >
          Complete Call
        </button>
      </div>

      {/* Escalation Timeline */}
      <div className="rounded-2xl border border-navy/10 bg-surface p-4">
        <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-navy-muted">
          Escalation &amp; Handoff Timeline
        </h3>
        {call.escalation.timeline.length === 0 ? (
          <p className="mt-2 text-xs text-navy-muted">No escalation events recorded yet.</p>
        ) : (
          <ol className="mt-2.5 space-y-2 text-xs">
            {call.escalation.timeline.map((evt) => (
              <li
                key={evt.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-frost/70 px-3 py-2"
              >
                <span className="font-semibold text-navy">{evt.event}</span>
                <span className="text-[11px] text-navy-muted">
                  {evt.actor} · {evt.timestamp}
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>

      {confirmMode ? (
        <HumanTakeoverDialog
          open={true}
          callId={call.id}
          callerName={call.callerName}
          actionTitle={dialogConfig[confirmMode].title}
          actionDescription={dialogConfig[confirmMode].desc}
          requiresReason={dialogConfig[confirmMode].requiresReason}
          onCancel={() => setConfirmMode(null)}
          onConfirm={handleConfirm}
        />
      ) : null}
    </div>
  );
}
