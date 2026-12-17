import { useState } from 'react';
import { ArrowDown, ArrowUp, Plus } from 'lucide-react';
import { STOP_STATUSES, STOP_TYPES } from '@/data/trips.mock';
import type { TripStop, TripStopStatus, TripStopType } from '@/types/trip.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface TripStopEditorProps {
  stops: ReadonlyArray<TripStop>;
  onAddStop: (params: {
    locationName: string;
    stopType: TripStopType;
    estimatedArrival: string;
  }) => void;
  onReorderStop: (index: number, direction: 'up' | 'down') => void;
  onUpdateStopStatus: (params: {
    stopId: string;
    status: TripStopStatus;
    loadingStatus: TripStop['loadingStatus'];
    skipReason?: string;
  }) => { ok: boolean; error?: string };
}

export function TripStopEditor({
  stops,
  onAddStop,
  onReorderStop,
  onUpdateStopStatus,
}: TripStopEditorProps): JSX.Element {
  const [newLoc, setNewLoc] = useState('');
  const [newType, setNewType] = useState<TripStopType>('Warehouse');
  const [newEta, setNewEta] = useState('15:00 IST');
  const [skipReasons, setSkipReasons] = useState<Record<string, string>>({});
  const [stopError, setStopError] = useState<string | null>(null);

  const handleAdd = (e: React.FormEvent): void => {
    e.preventDefault();
    if (!newLoc.trim()) return;
    onAddStop({ locationName: newLoc.trim(), stopType: newType, estimatedArrival: newEta });
    setNewLoc('');
  };

  return (
    <div className="space-y-4 text-xs">
      <form onSubmit={handleAdd} className="fv-card flex flex-wrap items-end gap-3 p-4">
        <label className="min-w-[200px] flex-1 font-semibold text-navy">
          Add Intermediate Stop
          <input
            type="text"
            value={newLoc}
            onChange={(e) => setNewLoc(e.target.value)}
            placeholder="e.g., Krishnagiri Toll Rest Bay"
            className="mt-1 h-9 w-full rounded-xl border border-navy/15 bg-frost px-3 text-xs text-navy"
          />
        </label>
        <label className="font-semibold text-navy">
          Stop Type
          <select
            value={newType}
            onChange={(e) => setNewType(e.target.value as TripStopType)}
            className="mt-1 h-9 w-full rounded-xl border border-navy/15 bg-frost px-2.5 text-xs text-navy"
          >
            {STOP_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
        <label className="font-semibold text-navy">
          Est. Arrival
          <input
            type="text"
            value={newEta}
            onChange={(e) => setNewEta(e.target.value)}
            className="mt-1 h-9 w-28 rounded-xl border border-navy/15 bg-frost px-2.5 text-xs text-navy"
          />
        </label>
        <button type="submit" className="btn-primary h-9 gap-1 text-xs">
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add Stop
        </button>
      </form>

      {stopError ? (
        <div
          role="alert"
          className="rounded-xl border border-coral-deep/30 bg-coral-soft p-3 font-semibold text-coral-ink"
        >
          {stopError}
        </div>
      ) : null}

      <div className="space-y-2.5">
        {stops.map((stop, idx) => (
          <div key={stop.id} className="fv-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="grid h-7 w-7 place-items-center rounded-xl bg-navy font-mono font-bold text-frost">
                  {stop.sequence}
                </span>
                <div>
                  <strong className="text-sm text-navy">{stop.locationName}</strong>
                  <div className="text-navy-muted">
                    {stop.stopType} · ETA {stop.estimatedArrival} · Handling: {stop.loadingStatus}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge
                  tone={
                    stop.status === 'Completed'
                      ? 'success'
                      : stop.status === 'Delayed' || stop.status === 'Skipped'
                        ? 'coral'
                        : 'powder'
                  }
                >
                  {stop.status}
                </StatusBadge>

                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => onReorderStop(idx, 'up')}
                  aria-label={`Move stop ${stop.sequence} up`}
                  className="grid h-7 w-7 place-items-center rounded-lg border border-navy/15 bg-frost text-navy disabled:opacity-40"
                >
                  <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  disabled={idx === stops.length - 1}
                  onClick={() => onReorderStop(idx, 'down')}
                  aria-label={`Move stop ${stop.sequence} down`}
                  className="grid h-7 w-7 place-items-center rounded-lg border border-navy/15 bg-frost text-navy disabled:opacity-40"
                >
                  <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>

                <input
                  type="text"
                  value={skipReasons[stop.id] ?? stop.skipReason ?? ''}
                  onChange={(e) =>
                    setSkipReasons((prev) => ({ ...prev, [stop.id]: e.target.value }))
                  }
                  placeholder="Reason (required if Skipping)"
                  aria-label={`Skip explanation for stop ${stop.sequence}`}
                  className="h-8 w-44 rounded-lg border border-navy/15 bg-frost px-2 text-xs text-navy"
                />

                <select
                  aria-label={`Update status for stop ${stop.sequence}`}
                  value={stop.status}
                  onChange={(e) => {
                    const nextStatus = e.target.value as TripStopStatus;
                    const res = onUpdateStopStatus({
                      stopId: stop.id,
                      status: nextStatus,
                      loadingStatus:
                        nextStatus === 'Completed'
                          ? 'Done'
                          : nextStatus === 'Loading'
                            ? 'Loading'
                            : stop.loadingStatus,
                      skipReason: skipReasons[stop.id] ?? stop.skipReason,
                    });
                    setStopError(res.ok ? null : (res.error ?? 'Stop update failed.'));
                  }}
                  className="h-8 rounded-lg border border-navy/15 bg-surface px-2 font-semibold text-navy"
                >
                  {STOP_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            {stop.skipReason ? (
              <p className="mt-2 font-medium text-coral-ink">Skip reason: {stop.skipReason}</p>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
