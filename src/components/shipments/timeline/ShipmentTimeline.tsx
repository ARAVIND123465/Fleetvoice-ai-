import { useState } from 'react';
import { Clock, ShieldAlert } from 'lucide-react';
import { VALID_SHIPMENT_TRANSITIONS } from '@/services/mockShipment.service';
import type { RegistryShipmentStatus, ShipmentEvent } from '@/types/shipment.types';
import { EmptyState } from '@/components/shared/EmptyState';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface ShipmentTimelineProps {
  currentStatus: RegistryShipmentStatus;
  events: ReadonlyArray<ShipmentEvent>;
  onTransitionStatus: (
    nextStatus: RegistryShipmentStatus,
    note: string,
  ) => {
    ok: boolean;
    error?: string;
  };
}

export function ShipmentTimeline({
  currentStatus,
  events,
  onTransitionStatus,
}: ShipmentTimelineProps): JSX.Element {
  const allowedNext = VALID_SHIPMENT_TRANSITIONS[currentStatus];
  const [selectedNext, setSelectedNext] = useState<string>(allowedNext[0] ?? '');
  const [note, setNote] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleTransition = (): void => {
    setErrorMsg(null);
    if (!selectedNext) return;
    const res = onTransitionStatus(
      selectedNext as RegistryShipmentStatus,
      note.trim() || `Operator transitioned shipment to ${selectedNext}.`,
    );
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Transition blocked.');
      return;
    }
    setNote('');
  };

  return (
    <div className="space-y-4">
      <div className="fv-card space-y-3 p-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold text-navy">
              Lifecycle Transition Guard
            </h2>
            <p className="text-navy-muted">
              Current state: <strong>{currentStatus}</strong>. Only valid next states in the
              shipment lifecycle graph are permitted.
            </p>
          </div>
          {allowedNext.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedNext}
                onChange={(e) => setSelectedNext(e.target.value)}
                aria-label="Next valid shipment status"
                className="h-9 rounded-xl border border-navy/15 bg-frost px-2.5 text-xs font-semibold text-navy"
              >
                {allowedNext.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Transition note..."
                className="h-9 rounded-xl border border-navy/15 bg-frost px-3 text-xs text-navy"
              />
              <button type="button" onClick={handleTransition} className="btn-primary text-xs">
                Update Status
              </button>
            </div>
          ) : (
            <StatusBadge tone="powder">Terminal State ({currentStatus})</StatusBadge>
          )}
        </div>

        {errorMsg ? (
          <div className="rounded-xl border border-coral-deep/30 bg-coral-soft p-2.5 font-semibold text-coral-ink">
            {errorMsg}
          </div>
        ) : null}
      </div>

      {events.length === 0 ? (
        <EmptyState
          title="No timeline events recorded"
          description="Operational transitions, Voice AI calls, and ETA proposals will appear chronologically here."
        />
      ) : (
        <ol className="space-y-3" aria-label="Chronological shipment timeline">
          {events.map((evt) => (
            <li
              key={evt.id}
              className={`fv-card p-4 text-xs ${
                evt.isProposedOnly ? 'border-coral-deep/30 bg-coral-soft/20' : ''
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  {evt.isProposedOnly ? (
                    <ShieldAlert className="h-4 w-4 text-coral-deep" aria-hidden="true" />
                  ) : (
                    <Clock className="h-4 w-4 text-navy-muted" aria-hidden="true" />
                  )}
                  <strong className="text-sm font-semibold text-navy">{evt.eventType}</strong>
                  <StatusBadge tone={evt.isProposedOnly ? 'coral' : 'powder'}>
                    {evt.isProposedOnly ? 'Proposed (Awaiting Approval)' : evt.source}
                  </StatusBadge>
                </div>
                <span className="font-mono text-navy-muted">{evt.timestamp}</span>
              </div>
              <p className="mt-1.5 text-navy-muted">{evt.description}</p>
              <div className="mt-2 flex flex-wrap gap-3 text-[11px] font-medium text-navy/80">
                <span>Actor: {evt.actor}</span>
                <span>Entity: {evt.relatedEntity}</span>
                {evt.previousStatus && evt.updatedStatus ? (
                  <span>
                    Transition: {evt.previousStatus} → {evt.updatedStatus}
                  </span>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
