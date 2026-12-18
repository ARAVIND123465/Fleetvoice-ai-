import { ArrowLeft, Edit3, GitBranch, History } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Incident, SLAStatus } from '@/types/incident.types';
import { PageHeader } from '@/components/shared/PageHeader';
import { SLACountdown } from '../timeline/SLACountdown';
import { IncidentSeverityBadge } from './IncidentSeverityBadge';
import { IncidentStatusBadge } from './IncidentStatusBadge';

interface IncidentDetailHeaderProps {
  incident: Incident;
  slaStatus?: SLAStatus;
}

export function IncidentDetailHeader({
  incident,
  slaStatus,
}: IncidentDetailHeaderProps): JSX.Element {
  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow={`${incident.id} · ${incident.category} · ${incident.source}`}
        title={incident.title}
        description={`${incident.reportedLocation} · Reported ${incident.reportedTimestamp} · Assigned Operator: ${incident.assignedOperator}`}
        badgeLabel={`${incident.severity} · Simulated`}
        badgeTone={
          incident.severity === 'Critical' || incident.severity === 'High' ? 'coral' : 'powder'
        }
        actions={
          <>
            <Link
              to="/app/incidents"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Incidents
            </Link>
            <Link
              to={`/app/incidents/${incident.id}/edit`}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
              Edit
            </Link>
            <Link
              to={`/app/incidents/${incident.id}/timeline`}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <History className="h-3.5 w-3.5" aria-hidden="true" />
              Full Timeline
            </Link>
            <Link
              to={`/app/incidents/${incident.id}/recovery`}
              className="btn-primary inline-flex min-h-[36px] items-center gap-1.5 text-xs"
            >
              <GitBranch className="h-3.5 w-3.5" aria-hidden="true" />
              Recovery Workspace
            </Link>
          </>
        }
      />

      <div className="fv-card flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <IncidentSeverityBadge severity={incident.severity} />
          <IncidentStatusBadge status={incident.status} />
          <span className="font-mono text-navy-muted">
            Shipment: <strong className="text-navy">{incident.shipmentId ?? 'None'}</strong>
          </span>
          <span className="font-mono text-navy-muted">
            Vehicle: <strong className="text-navy">{incident.vehicleReg ?? 'None'}</strong>
          </span>
        </div>
        {slaStatus ? <SLACountdown sla={slaStatus} /> : null}
      </div>
    </div>
  );
}
