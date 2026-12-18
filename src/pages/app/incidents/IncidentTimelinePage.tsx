import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useIncidentLifecycle } from '@/hooks/useIncidentLifecycle';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { IncidentTimeline } from '@/components/incidents/timeline/IncidentTimeline';
import { SLACountdown } from '@/components/incidents/timeline/SLACountdown';

export default function IncidentTimelinePage(): JSX.Element {
  const { incidentId } = useParams<{ incidentId: string }>();
  const { incident, slaStatus } = useIncidentLifecycle(incidentId);

  if (!incident) {
    return (
      <PageContainer>
        <EmptyState
          title="Incident timeline not found"
          description="Select an existing incident from Incident Management."
          action={
            <Link to="/app/incidents" className="btn-primary text-xs">
              Back to Incidents
            </Link>
          }
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer className="max-w-[1160px] space-y-6">
      <PageHeader
        eyebrow={`${incident.id} · Immutable Event Log`}
        title={`Incident Timeline · ${incident.id}`}
        description={incident.title}
        badgeLabel="Chronological Trail"
        badgeTone="powder"
        actions={
          <Link
            to={`/app/incidents/${incident.id}`}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Incident Detail
          </Link>
        }
      />

      {slaStatus ? (
        <div className="fv-card p-4">
          <SLACountdown sla={slaStatus} />
        </div>
      ) : null}

      <IncidentTimeline events={incident.timeline} />
    </PageContainer>
  );
}
