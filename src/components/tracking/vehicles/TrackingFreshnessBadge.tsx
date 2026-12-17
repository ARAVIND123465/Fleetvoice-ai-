import type { LocationFreshness, TrackingStatus } from '@/types/tracking.types';
import { StatusBadge, type StatusTone } from '@/components/shared/StatusBadge';

const FRESHNESS_TONE: Readonly<Record<LocationFreshness, StatusTone>> = {
  'Recent update': 'success',
  'Delayed update': 'powder',
  'Stale location': 'coral',
  Offline: 'coral',
  Unknown: 'powder',
};

const TRACKING_TONE: Readonly<Record<TrackingStatus, StatusTone>> = {
  Moving: 'success',
  Stopped: 'powder',
  Idle: 'powder',
  'At warehouse': 'navy',
  Delayed: 'coral',
  'Breakdown reported': 'coral',
  Offline: 'coral',
  'Location unavailable': 'powder',
};

export function TrackingFreshnessBadge({
  freshness,
  className,
}: {
  freshness: LocationFreshness;
  className?: string;
}): JSX.Element {
  return (
    <StatusBadge tone={FRESHNESS_TONE[freshness]} className={className}>
      {freshness}
    </StatusBadge>
  );
}

export function TrackingStatusBadge({
  status,
  className,
}: {
  status: TrackingStatus;
  className?: string;
}): JSX.Element {
  return (
    <StatusBadge tone={TRACKING_TONE[status]} className={className}>
      {status}
    </StatusBadge>
  );
}
