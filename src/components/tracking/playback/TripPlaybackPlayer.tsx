import { Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react';
import { TRACKING_CITY_HUBS } from '@/data/tracking.mock';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useTripPlayback } from '@/hooks/useTripPlayback';
import type { LocationHistory } from '@/types/tracking.types';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { PlaybackTimeline } from './PlaybackTimeline';

interface TripPlaybackPlayerProps {
  history: LocationHistory;
}

export function TripPlaybackPlayer({ history }: TripPlaybackPlayerProps): JSX.Element {
  const reducedMotion = useReducedMotion();
  const {
    playing,
    currentIndex,
    currentPoint,
    speedMultiplier,
    setSpeedMultiplier,
    play,
    pause,
    restart,
    seek,
    prevEvent,
    nextEvent,
  } = useTripPlayback(history.points);

  const polylineStr = history.points.map((p) => `${p.x},${p.y}`).join(' ');
  const completedStr = history.points
    .slice(0, currentIndex + 1)
    .map((p) => `${p.x},${p.y}`)
    .join(' ');

  return (
    <div className="space-y-5">
      <div className="fv-card space-y-4 p-5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <strong className="font-mono text-sm text-navy">
                {history.tripId} · {history.vehicleReg}
              </strong>
              <StatusBadge tone={playing ? 'coral' : 'powder'}>
                {playing
                  ? `Replaying · ${speedMultiplier}x`
                  : `Paused · Step ${currentIndex + 1}/${history.points.length}`}
              </StatusBadge>
            </div>
            <p className="mt-0.5 text-navy-muted">
              Date: {history.dateIso} · Movement: {history.movementDurationMin}m · Idle:{' '}
              {history.idleDurationMin}m
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={prevEvent}
              disabled={currentIndex <= 0}
              aria-label="Previous historical event"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-navy/15 bg-frost px-2.5 font-semibold text-navy disabled:opacity-45"
            >
              <SkipBack className="h-3.5 w-3.5" aria-hidden="true" />
              Prev
            </button>

            {!playing ? (
              <button
                type="button"
                onClick={play}
                aria-label="Play trip playback"
                className="btn-primary h-8 gap-1 px-3 text-xs"
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                {currentIndex > 0 && currentIndex < history.points.length - 1 ? 'Resume' : 'Play'}
              </button>
            ) : (
              <button
                type="button"
                onClick={pause}
                aria-label="Pause trip playback"
                className="inline-flex h-8 items-center gap-1 rounded-xl bg-coral px-3 font-bold text-navy"
              >
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                Pause
              </button>
            )}

            <button
              type="button"
              onClick={nextEvent}
              disabled={currentIndex >= history.points.length - 1}
              aria-label="Next historical event"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-navy/15 bg-frost px-2.5 font-semibold text-navy disabled:opacity-45"
            >
              Next
              <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={restart}
              aria-label="Restart trip playback"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-navy/15 bg-frost px-2.5 font-semibold text-navy"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Restart
            </button>

            <label className="ml-2 inline-flex items-center gap-1 font-semibold text-navy">
              Speed:
              <select
                aria-label="Playback speed multiplier"
                value={speedMultiplier}
                onChange={(e) => setSpeedMultiplier(Number(e.target.value) as 1 | 2 | 5 | 10)}
                className="h-8 rounded-lg border border-navy/15 bg-frost px-2 font-semibold text-navy"
              >
                <option value={1}>1x</option>
                <option value={2}>2x</option>
                <option value={5}>5x</option>
                <option value={10}>10x</option>
              </select>
            </label>
          </div>
        </div>

        <label className="block font-semibold text-navy">
          <span className="sr-only">Seek playback timeline</span>
          <input
            type="range"
            min={0}
            max={Math.max(0, history.points.length - 1)}
            value={currentIndex}
            onChange={(e) => seek(Number(e.target.value))}
            aria-label="Seek trip playback checkpoint"
            className="w-full accent-navy"
          />
        </label>

        {currentPoint ? (
          <div className="dark-surface grid grid-cols-2 gap-3 rounded-2xl bg-navy p-4 text-frost sm:grid-cols-4">
            <div>
              <span className="block text-[10px] font-bold uppercase text-powder">Timestamp</span>
              <strong className="font-mono">{currentPoint.timestamp}</strong>
            </div>
            <div>
              <span className="block text-[10px] font-bold uppercase text-powder">Location</span>
              <strong>{currentPoint.locationLabel}</strong>
            </div>
            <div>
              <span className="block text-[10px] font-bold uppercase text-powder">
                Simulated Speed
              </span>
              <strong className="font-mono">
                {currentPoint.dataMissing ? 'Signal gap' : `${currentPoint.speedKmph} km/h`}
              </strong>
            </div>
            <div>
              <span className="block text-[10px] font-bold uppercase text-powder">Event</span>
              <strong>{currentPoint.eventType}</strong>
            </div>
          </div>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.2fr_1fr]">
        <div className="fv-card overflow-hidden p-4">
          <div className="overflow-hidden rounded-2xl border border-navy/10 bg-frost/80">
            <svg
              viewBox="80 20 400 350"
              role="img"
              aria-label={`Historical route playback visualization for ${history.tripId}`}
              className="h-[340px] w-full"
            >
              <polyline
                points={polylineStr}
                fill="none"
                stroke="var(--fv-powder)"
                strokeWidth="3.5"
                strokeDasharray="6 4"
              />
              {history.points.slice(0, currentIndex + 1).length >= 2 ? (
                <polyline
                  points={completedStr}
                  fill="none"
                  stroke="var(--fv-navy)"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                />
              ) : null}
              {TRACKING_CITY_HUBS.map((city) => (
                <g key={city.id} transform={`translate(${city.x}, ${city.y})`}>
                  <circle r="3" fill="var(--fv-muted)" />
                  <text x="6" y="3" fill="var(--fv-muted)" fontSize="9">
                    {city.name}
                  </text>
                </g>
              ))}
              {history.points.map((pt, idx) => (
                <circle
                  key={pt.id}
                  cx={pt.x}
                  cy={pt.y}
                  r={pt.incidentId ? 6.5 : 4.5}
                  fill={
                    pt.incidentId
                      ? 'var(--fv-coral)'
                      : idx <= currentIndex
                        ? 'var(--fv-navy)'
                        : 'var(--fv-surface)'
                  }
                  stroke="var(--fv-navy)"
                  strokeWidth="1.5"
                />
              ))}
              {currentPoint ? (
                <g
                  transform={`translate(${currentPoint.x}, ${currentPoint.y})`}
                  style={reducedMotion ? undefined : { transition: 'transform 300ms ease-out' }}
                >
                  <circle
                    r="11"
                    fill="var(--fv-coral)"
                    stroke="var(--fv-surface)"
                    strokeWidth="2.5"
                  />
                  <text
                    x="0"
                    y="3.5"
                    textAnchor="middle"
                    fill="var(--fv-navy)"
                    fontSize="9"
                    fontWeight="800"
                  >
                    ▶
                  </text>
                </g>
              ) : null}
            </svg>
          </div>
        </div>

        <div className="fv-card p-4">
          <h3 className="mb-3 font-display text-lg font-semibold text-navy">Checkpoint Sequence</h3>
          <PlaybackTimeline
            points={history.points}
            currentIndex={currentIndex}
            onSelectIndex={seek}
          />
        </div>
      </div>
    </div>
  );
}
