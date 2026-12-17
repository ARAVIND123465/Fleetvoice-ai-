import type { LocationHistoryPoint } from '@/types/tracking.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface PlaybackTimelineProps {
  points: ReadonlyArray<LocationHistoryPoint>;
  currentIndex: number;
  onSelectIndex: (idx: number) => void;
}

export function PlaybackTimeline({
  points,
  currentIndex,
  onSelectIndex,
}: PlaybackTimelineProps): JSX.Element {
  return (
    <ol className="space-y-2 text-xs" aria-label="Historical playback checkpoints">
      {points.map((pt, idx) => {
        const active = idx === currentIndex;
        const past = idx < currentIndex;
        return (
          <li key={pt.id}>
            <button
              type="button"
              onClick={() => onSelectIndex(idx)}
              className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-3 text-left transition-colors ${
                active
                  ? 'border-powder-deep bg-powder-soft/70 text-navy'
                  : past
                    ? 'border-navy/10 bg-surface text-navy'
                    : 'border-navy/10 bg-frost/70 text-navy-muted'
              }`}
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-bold text-navy">{pt.timestamp}</span>
                  <StatusBadge
                    tone={
                      pt.eventType === 'Breakdown' || pt.eventType === 'Deviation'
                        ? 'coral'
                        : 'powder'
                    }
                  >
                    {pt.eventType}
                  </StatusBadge>
                </div>
                <strong className="mt-1 block text-navy">{pt.locationLabel}</strong>
                {pt.exceptionNote ? (
                  <span className="block text-[11px] text-navy-muted">{pt.exceptionNote}</span>
                ) : null}
              </div>
              <span className="shrink-0 font-mono text-[11px] font-semibold text-navy">
                {pt.dataMissing ? 'Gap' : `${pt.speedKmph} km/h`}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
