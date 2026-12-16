import { AlertTriangle, PhoneCall } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { VoiceCall } from '@/types/call.types';
import { cn } from '@/lib/utils';
import { CallDurationTimer } from './CallDurationTimer';
import { CallStatusBadge } from './CallStatusBadge';

interface ActiveCallCardProps {
  call: VoiceCall;
  selected: boolean;
  onSelect: (callId: string) => void;
}

export function ActiveCallCard({ call, selected, onSelect }: ActiveCallCardProps): JSX.Element {
  return (
    <article
      className={cn(
        'rounded-2xl border p-3.5 transition-colors',
        selected
          ? 'border-coral bg-powder-soft/55'
          : 'border-navy/15 bg-frost/65 hover:border-navy/30 hover:bg-powder-soft/30',
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <button
          type="button"
          onClick={() => onSelect(call.id)}
          aria-label={`Select call ${call.id} with ${call.callerName}`}
          aria-pressed={selected}
          className="flex flex-1 items-start gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral"
        >
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-navy text-frost">
            <PhoneCall className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-1.5">
              <code className="font-mono text-[11px] font-bold text-navy-muted">{call.id}</code>
              <strong className="text-sm font-bold text-navy">{call.callerName}</strong>
              {call.metadata.escalationIndicator ? (
                <AlertTriangle
                  aria-label="Escalation flagged"
                  className="h-3.5 w-3.5 text-coral-deep"
                />
              ) : null}
            </span>
            <span className="mt-0.5 block text-[11px] text-navy-muted">
              {call.agentName} · {call.language} · {call.direction}
            </span>
            <span className="mt-0.5 block text-[11px] font-semibold text-navy">
              {call.purpose} · {call.relatedShipmentId} · Priority: {call.metadata.priority}
            </span>
          </span>
        </button>

        <div className="flex flex-col items-end gap-1.5">
          <CallStatusBadge status={call.status} />
          <div className="flex items-center gap-2 text-navy">
            <span className="text-[10px] text-navy-muted">{call.metadata.startTimeLabel}</span>
            <CallDurationTimer seconds={call.durationSec} />
          </div>
        </div>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-navy/10 pt-2 text-[11px]">
        <span className="text-navy-muted">{call.metadata.regionLabel}</span>
        <Link
          to={`/app/live-calls/${call.id}`}
          className="font-bold text-navy hover:text-coral-deep hover:underline"
        >
          Open Full Call View →
        </Link>
      </div>
    </article>
  );
}
