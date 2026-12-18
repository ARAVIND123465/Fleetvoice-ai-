import { useMemo } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useIncidentLifecycle } from '@/hooks/useIncidentLifecycle';
import { buildDeterministicRecoveryOptions } from '@/services/mockRecovery.service';
import { useApprovalsStore } from '@/stores/approvals.store';
import { useAuthStore } from '@/stores/auth.store';
import { useDriversStore } from '@/stores/drivers.store';
import { useFleetStore } from '@/stores/fleet.store';
import { useIncidentsStore } from '@/stores/incidents.store';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { RecoveryPlanBuilder } from '@/components/incidents/recovery/RecoveryPlanBuilder';

export default function IncidentRecoveryPage(): JSX.Element {
  const { incidentId } = useParams<{ incidentId: string }>();
  const actorName = useAuthStore((s) => s.user.fullName);
  const { incident, recoveryPlan } = useIncidentLifecycle(incidentId);

  const vehicles = useFleetStore((s) => s.vehicles);
  const drivers = useDriversStore((s) => s.drivers);
  const allApprovals = useApprovalsStore((s) => s.requests);

  const createOrUpdateRecoveryPlan = useIncidentsStore((s) => s.createOrUpdateRecoveryPlan);
  const addRecoveryActionStep = useIncidentsStore((s) => s.addRecoveryActionStep);
  const removeRecoveryActionStep = useIncidentsStore((s) => s.removeRecoveryActionStep);
  const reorderRecoveryActionStep = useIncidentsStore((s) => s.reorderRecoveryActionStep);
  const executeRecoveryActionStep = useIncidentsStore((s) => s.executeRecoveryActionStep);

  const options = useMemo(
    () => (incident ? buildDeterministicRecoveryOptions(incident, vehicles, drivers) : []),
    [incident, vehicles, drivers],
  );

  if (!incident) {
    return (
      <PageContainer>
        <EmptyState
          title="Incident recovery workspace unavailable"
          description="Select an existing simulated incident from the Incident Command Center."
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
    <PageContainer className="max-w-[1360px] space-y-6">
      <PageHeader
        eyebrow={`${incident.id} · Recovery Planning`}
        title={`Recovery Plan Workspace · ${incident.id}`}
        description={`Select deterministic standby options, reorder steps, and verify approval dependencies for ${incident.title}.`}
        badgeLabel="Simulated Recovery Builder"
        badgeTone="coral"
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

      <RecoveryPlanBuilder
        incident={incident}
        options={options}
        plan={recoveryPlan}
        approvals={allApprovals.filter((a) => a.workspaceId === incident.workspaceId)}
        onSelectOption={(opt) =>
          createOrUpdateRecoveryPlan(incident.workspaceId, incident.id, opt, actorName)
        }
        onAddStep={addRecoveryActionStep}
        onRemoveStep={removeRecoveryActionStep}
        onReorderStep={reorderRecoveryActionStep}
        onExecuteStep={(planId, actionId) =>
          executeRecoveryActionStep(planId, actionId, allApprovals, actorName)
        }
      />
    </PageContainer>
  );
}
