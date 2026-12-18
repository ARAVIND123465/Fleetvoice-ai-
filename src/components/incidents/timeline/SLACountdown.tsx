import { AlertTriangle, Clock } from 'lucide-react';
import type { SLAStatus } from '@/types/incident.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface SLACountdownProps {
  sla: SLAStatus;
  compact?: boolean;
}

export function SLACountdown({ sla, compact = false }: SLACountdownProps): JSX.Element {
  const tone =
    sla.status === 'Overdue' || sla.status === 'Resolved outside target'
      ? 'coral'
      : sla.status === 'Approaching deadline'
        ? 'navy'
        : sla.status === 'Resolved within target'
          ? 'success'
          : 'powder';

  const label =
    sla.status === 'Overdue'
      ? `${sla.overdueMinutes}m overdue (Demo SLA)`
      : sla.status === 'Resolved within target' || sla.status === 'Resolved outside target'
        ? sla.status
        : `${sla.remainingMinutes}m left (${sla.status})`;

  return (
    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
      <StatusBadge tone={tone} className="inline-flex items-center gap-1">
        {sla.status === 'Overdue' ? (
          <AlertTriangle className="h-3 w-3" aria-hidden="true" />
        ) : (
          <Clock className="h-3 w-3" aria-hidden="true" />
        )}
        <span>{label}</span>
      </StatusBadge>
      {!compact ? (
        <span className="text-navy-muted">
          Target: {sla.resolutionDeadlineLabel} · Elapsed: {sla.elapsedMinutes}m (Demo
          configuration)
        </span>
      ) : null}
    </div>
  );
}
