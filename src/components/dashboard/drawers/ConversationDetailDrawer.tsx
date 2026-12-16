import { CheckCircle2, PhoneCall } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { VoiceConversationRecord } from '@/types/conversation.types';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { buttonVariants } from '@/components/ui/buttonVariants';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';

interface ConversationDetailDrawerProps {
  conversation: VoiceConversationRecord | null;
  onClose: () => void;
}

export function ConversationDetailDrawer({
  conversation,
  onClose,
}: ConversationDetailDrawerProps): JSX.Element {
  return (
    <Sheet open={Boolean(conversation)} onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <SheetContent className="w-[min(480px,95vw)] overflow-y-auto">
        {conversation ? (
          <div className="mt-2 space-y-5">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge
                  tone={
                    conversation.status === 'Failed' || conversation.status === 'Escalated'
                      ? 'coral'
                      : conversation.status === 'Completed'
                        ? 'success'
                        : 'powder'
                  }
                >
                  {conversation.status} · Simulated
                </StatusBadge>
                <span className="text-xs font-semibold text-navy-muted">
                  {conversation.language}
                </span>
              </div>
              <SheetTitle className="mt-2">{conversation.participantName}</SheetTitle>
              <SheetDescription>
                {conversation.voiceAgentName} · {conversation.purpose}
              </SheetDescription>
            </div>

            <div className="rounded-2xl border border-navy/10 bg-frost/60 p-4 text-xs">
              <strong className="block text-navy">Conversation Summary</strong>
              <p className="mt-1 leading-relaxed text-navy-muted">{conversation.summary}</p>
              <div className="mt-3 grid grid-cols-2 gap-2 border-t border-navy/10 pt-2.5">
                <div>
                  <span className="text-navy-muted">Related Shipment</span>
                  <strong className="block text-navy">{conversation.relatedShipmentId}</strong>
                </div>
                <div>
                  <span className="text-navy-muted">Related Vehicle</span>
                  <strong className="block text-navy">{conversation.relatedVehicleReg}</strong>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-navy-muted">
                Simulated Transcript
              </h3>
              <div className="mt-2 space-y-2.5">
                {conversation.transcript.map((line, idx) => (
                  <div
                    key={`${conversation.id}-tr-${idx}`}
                    className={cn(
                      'rounded-xl border p-3 text-xs',
                      line.speaker === 'AI Agent'
                        ? 'border-navy/10 bg-frost/70 text-navy'
                        : 'border-powder-deep/30 bg-powder-soft/40 text-navy',
                    )}
                  >
                    <div className="flex items-center justify-between text-[11px] font-bold text-navy-muted">
                      <span>{line.speaker}</span>
                      <span>{line.timeOffset}</span>
                    </div>
                    <p className="mt-1 leading-relaxed">{line.text}</p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-navy-muted">
                Simulated AI Actions &amp; Outcome
              </h3>
              <ul className="mt-2 space-y-1.5">
                {conversation.simulatedActions.map((act) => (
                  <li key={act} className="flex items-start gap-2 text-xs text-navy">
                    <CheckCircle2
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success"
                      aria-hidden="true"
                    />
                    <span>{act}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 rounded-xl border border-navy/10 bg-surface p-3 text-xs">
                <span className="font-bold text-navy">Operational outcome: </span>
                <span className="text-navy-muted">{conversation.operationalOutcome}</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                to={`/app/conversations/${conversation.id}`}
                onClick={onClose}
                className="btn-primary flex-1 text-xs"
              >
                Open Conversation Detail
              </Link>
              <Link
                to="/app/conversations"
                onClick={onClose}
                className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'flex-1 gap-1.5')}
              >
                <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                Conversation History
              </Link>
            </div>
          </div>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
