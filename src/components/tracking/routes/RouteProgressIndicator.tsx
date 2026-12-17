import type { VehicleRoute } from '@/types/tracking.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface RouteProgressIndicatorProps {
  route: VehicleRoute;
}

export function RouteProgressIndicator({ route }: RouteProgressIndicatorProps): JSX.Element {
  return (
    <div className="space-y-2 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-navy">
          {route.progress.completedStops} / {route.progress.totalStops} stops completed ·{' '}
          {route.progress.simulatedDistanceTraveledKm} / {route.progress.estimatedDistanceKm} km
          (Illustrative)
        </span>
        <StatusBadge
          tone={
            route.status === 'Completed'
              ? 'success'
              : route.status === 'Deviated' ||
                  route.status === 'Delayed' ||
                  route.status === 'Interrupted'
                ? 'coral'
                : 'powder'
          }
        >
          {route.status} · {route.progress.progressPct}%
        </StatusBadge>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-frost">
        <div
          className={`h-full rounded-full ${
            route.status === 'Deviated' || route.status === 'Interrupted' ? 'bg-coral' : 'bg-navy'
          }`}
          style={{ width: `${route.progress.progressPct}%` }}
        />
      </div>
    </div>
  );
}
