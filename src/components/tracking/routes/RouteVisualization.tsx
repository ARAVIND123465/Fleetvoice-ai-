import { Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { VehicleRoute } from '@/types/tracking.types';
import { RouteProgressIndicator } from './RouteProgressIndicator';

interface RouteVisualizationProps {
  route: VehicleRoute;
}

export function RouteVisualization({ route }: RouteVisualizationProps): JSX.Element {
  const fullStr = route.points.map((p) => `${p.x},${p.y}`).join(' ');
  const completedStr = route.points
    .filter((p) => p.completed)
    .map((p) => `${p.x},${p.y}`)
    .join(' ');
  const deviationStr = route.deviationPoints.map((d) => `${d.x},${d.y}`).join(' ');

  return (
    <article className="fv-card space-y-4 p-5 text-xs">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <strong className="font-mono text-sm text-navy">
            {route.id} · Trip {route.tripId}
          </strong>
          <h3 className="mt-0.5 font-display text-lg font-semibold text-navy">
            {route.origin} → {route.destination}
          </h3>
          <p className="text-navy-muted">
            Planned Arrival: {route.plannedArrival} · Current ETA: {route.currentEstimatedEta}
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            to={`/app/tracking/playback/${route.tripId}`}
            className="btn-primary inline-flex items-center gap-1 text-xs"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            Replay Trip
          </Link>
          <Link
            to={`/app/trips/${route.tripId}`}
            className="inline-flex items-center rounded-xl border border-navy/15 bg-frost px-3 py-1.5 font-semibold text-navy hover:bg-powder-soft"
          >
            Trip Detail
          </Link>
        </div>
      </div>

      <RouteProgressIndicator route={route} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.2fr_1fr]">
        <div className="overflow-hidden rounded-2xl border border-navy/10 bg-frost/75 p-2">
          <svg
            viewBox="100 20 380 340"
            role="img"
            aria-label={`Illustrative route diagram for ${route.id}`}
            className="h-[190px] w-full"
          >
            <polyline
              points={fullStr}
              fill="none"
              stroke="var(--fv-powder-deep)"
              strokeWidth="4"
              strokeDasharray="6 4"
            />
            {completedStr.includes(' ') ? (
              <polyline
                points={completedStr}
                fill="none"
                stroke="var(--fv-navy)"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
            ) : null}
            {route.deviationPoints.length >= 2 ? (
              <polyline
                points={deviationStr}
                fill="none"
                stroke="var(--fv-coral)"
                strokeWidth="4"
                strokeDasharray="4 3"
              />
            ) : null}
            {route.points.map((pt) => (
              <g key={pt.id} transform={`translate(${pt.x}, ${pt.y})`}>
                <circle
                  r="5.5"
                  fill={
                    pt.isDeviated
                      ? 'var(--fv-coral)'
                      : pt.completed
                        ? 'var(--fv-navy)'
                        : 'var(--fv-surface)'
                  }
                  stroke="var(--fv-navy)"
                  strokeWidth="2"
                />
                <text x="9" y="3.5" fill="var(--fv-navy)" fontSize="10" fontWeight="700">
                  {pt.label}
                </text>
              </g>
            ))}
          </svg>
        </div>

        <ol className="space-y-2">
          {route.points.map((pt, i) => (
            <li
              key={pt.id}
              className="flex items-center justify-between rounded-xl border border-navy/10 bg-frost/75 px-3 py-2"
            >
              <div>
                <span className="mr-2 font-mono font-bold text-navy-muted">#{i + 1}</span>
                <strong className="text-navy">{pt.label}</strong>
              </div>
              <span
                className={`font-semibold ${
                  pt.isDeviated
                    ? 'text-coral-deep'
                    : pt.completed
                      ? 'text-success'
                      : 'text-navy-muted'
                }`}
              >
                {pt.isDeviated ? 'Deviated' : pt.completed ? 'Completed' : 'Remaining'}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </article>
  );
}
