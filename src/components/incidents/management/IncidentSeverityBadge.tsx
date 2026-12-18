import { AlertCircle, AlertTriangle, Info, OctagonAlert } from 'lucide-react';
import type { ExtendedIncidentSeverity } from '@/types/incident.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface IncidentSeverityBadgeProps {
  severity: ExtendedIncidentSeverity;
}

export function IncidentSeverityBadge({ severity }: IncidentSeverityBadgeProps): JSX.Element {
  const tone =
    severity === 'Critical' || severity === 'High'
      ? 'coral'
      : severity === 'Informational'
        ? 'powder'
        : 'navy';

  const Icon =
    severity === 'Critical'
      ? OctagonAlert
      : severity === 'High'
        ? AlertTriangle
        : severity === 'Informational'
          ? Info
          : AlertCircle;

  return (
    <StatusBadge tone={tone} className="inline-flex items-center gap-1">
      <Icon className="h-3 w-3" aria-hidden="true" />
      <span>{severity}</span>
    </StatusBadge>
  );
}
