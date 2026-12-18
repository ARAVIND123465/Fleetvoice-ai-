import { AlertCircle, CheckCircle2, Clock, PauseCircle, XCircle } from 'lucide-react';
import type { SubscriptionStatus } from '@/types/subscription.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function SubscriptionStatusBadge({ status }: { status: SubscriptionStatus }): JSX.Element {
  const tone =
    status === 'Active' || status === 'Trial'
      ? 'success'
      : status === 'Past due' ||
          status === 'Cancellation scheduled' ||
          status === 'Cancelled' ||
          status === 'Expired'
        ? 'coral'
        : 'powder';

  const Icon =
    status === 'Active'
      ? CheckCircle2
      : status === 'Trial' || status === 'Cancellation scheduled'
        ? Clock
        : status === 'Paused'
          ? PauseCircle
          : status === 'Past due'
            ? AlertCircle
            : XCircle;

  return (
    <StatusBadge tone={tone}>
      <Icon className="mr-1 inline h-3 w-3" aria-hidden="true" />
      {status}
    </StatusBadge>
  );
}
