import { CheckCircle2, Clock, ShieldAlert, Wrench, XCircle } from 'lucide-react';
import type { IncidentLifecycleStatus } from '@/types/incident.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface IncidentStatusBadgeProps {
  status: IncidentLifecycleStatus;
}

export function IncidentStatusBadge({ status }: IncidentStatusBadgeProps): JSX.Element {
  const tone =
    status === 'Resolved' || status === 'Closed'
      ? 'success'
      : status === 'Escalated' || status === 'Awaiting approval' || status === 'Reopened'
        ? 'coral'
        : status === 'Recovery in progress' || status === 'Cancelled'
          ? 'navy'
          : 'powder';

  const Icon =
    status === 'Resolved' || status === 'Closed'
      ? CheckCircle2
      : status === 'Escalated'
        ? ShieldAlert
        : status === 'Cancelled'
          ? XCircle
          : status === 'Recovery in progress'
            ? Wrench
            : Clock;

  return (
    <StatusBadge tone={tone} className="inline-flex items-center gap-1">
      <Icon className="h-3 w-3" aria-hidden="true" />
      <span>{status}</span>
    </StatusBadge>
  );
}
