import { useMemo, useState } from 'react';
import { ExternalLink, PhoneCall, Send, ShieldAlert } from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useIncidentLifecycle } from '@/hooks/useIncidentLifecycle';
import { buildDeterministicRecoveryOptions } from '@/services/mockRecovery.service';
import { useApprovalsStore } from '@/stores/approvals.store';
import { useAuthStore } from '@/stores/auth.store';
import { useDriversStore } from '@/stores/drivers.store';
import { useFleetStore } from '@/stores/fleet.store';
import { useIncidentsStore } from '@/stores/incidents.store';
import type { IncidentLifecycleStatus } from '@/types/incident.types';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ApprovalQueue } from '@/components/approvals/ApprovalQueue';
import { IncidentIntelligencePanel } from '@/components/incidents/intelligence/IncidentIntelligencePanel';
import { IncidentDetailHeader } from '@/components/incidents/management/IncidentDetailHeader';
import { RecoveryPlanBuilder } from '@/components/incidents/recovery/RecoveryPlanBuilder';
import { ResolutionChecklist } from '@/components/incidents/resolution/ResolutionChecklist';
import { RootCauseReviewForm } from '@/components/incidents/resolution/RootCauseReviewForm';
import { IncidentTimeline } from '@/components/incidents/timeline/IncidentTimeline';

const DETAIL_TABS = [
  'overview',
  'timeline',
  'entities',
  'conversations',
  'recovery',
  'approvals',
  'notes',
  'root-cause',
  'resolution',
  'activity',
] as const;

const SIMULATED_OPERATORS = ['Deepak K.', 'Meera S.', 'Ananya R.', 'Aravindhan R.'] as const;

export default function IncidentDetailPage(): JSX.Element {
  const { incidentId } = useParams<{ incidentId: string }>();
  const [searchParams] = useSearchParams();
  const reqTab = searchParams.get('tab');
  const initialTab = DETAIL_TABS.includes((reqTab ?? '') as (typeof DETAIL_TABS)[number])
    ? (reqTab as (typeof DETAIL_TABS)[number])
    : 'overview';

  const actorName = useAuthStore((s) => s.user.fullName);
  const currentRole = useAuthStore((s) => s.user.role);

  const {
    incident,
    validNextStatuses,
    recoveryPlan,
    relatedApprovals,
    pendingApprovalCount,
    relatedEscalations,
    slaStatus,
    linkedVehicle,
    linkedDriver,
    linkedShipment,
    linkedTrip,
    linkedWarehouse,
    linkedCalls,
  } = useIncidentLifecycle(incidentId);

  const vehicles = useFleetStore((s) => s.vehicles);
  const drivers = useDriversStore((s) => s.drivers);
  const allApprovals = useApprovalsStore((s) => s.requests);
  const decideApproval = useApprovalsStore((s) => s.decideApproval);

  const transitionIncidentStatus = useIncidentsStore((s) => s.transitionIncidentStatus);
  const assignIncidentOperator = useIncidentsStore((s) => s.assignIncidentOperator);
  const addIncidentNote = useIncidentsStore((s) => s.addIncidentNote);
  const updateRootCauseReview = useIncidentsStore((s) => s.updateRootCauseReview);
  const toggleResolutionChecklistItem = useIncidentsStore((s) => s.toggleResolutionChecklistItem);
  const closeIncidentWithSummary = useIncidentsStore((s) => s.closeIncidentWithSummary);
  const createOrUpdateRecoveryPlan = useIncidentsStore((s) => s.createOrUpdateRecoveryPlan);
  const addRecoveryActionStep = useIncidentsStore((s) => s.addRecoveryActionStep);
  const removeRecoveryActionStep = useIncidentsStore((s) => s.removeRecoveryActionStep);
  const reorderRecoveryActionStep = useIncidentsStore((s) => s.reorderRecoveryActionStep);
  const executeRecoveryActionStep = useIncidentsStore((s) => s.executeRecoveryActionStep);

  const [selectedNextStatus, setSelectedNextStatus] = useState<string>('');
  const [transitionReason, setTransitionReason] = useState('');
  const [transitionError, setTransitionError] = useState<string | null>(null);
  const [selectedOperator, setSelectedOperator] = useState<string>(SIMULATED_OPERATORS[0]);
  const [noteInput, setNoteInput] = useState('');

  const recoveryOptions = useMemo(
    () => (incident ? buildDeterministicRecoveryOptions(incident, vehicles, drivers) : []),
    [incident, vehicles, drivers],
  );

  if (!incident) {
    return (
      <PageContainer>
        <EmptyState
          title="Simulated incident not found"
          description="The requested incident ID does not exist in the active workspace."
          action={
            <Link to="/app/incidents" className="btn-primary text-xs">
              Back to Incident Command Center
            </Link>
          }
        />
      </PageContainer>
    );
  }

  const nextTarget =
    (selectedNextStatus as IncidentLifecycleStatus) || validNextStatuses[0] || incident.status;

  return (
    <PageContainer className="max-w-[1360px] space-y-6">
      <IncidentDetailHeader incident={incident} slaStatus={slaStatus} />

      <div className="fv-card flex flex-wrap items-end justify-between gap-3 p-4 text-xs">
        <div className="flex flex-wrap items-end gap-2">
          <label className="space-y-1 font-semibold text-navy">
            <span>Lifecycle Transition</span>
            <select
              aria-label="Next incident lifecycle status"
              value={nextTarget}
              onChange={(e) => setSelectedNextStatus(e.target.value)}
              className="block h-9 rounded-xl border border-navy/15 bg-frost/60 px-3 font-semibold text-navy"
            >
              {validNextStatuses.length === 0 ? (
                <option value={incident.status}>No valid forward transitions</option>
              ) : (
                validNextStatuses.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))
              )}
            </select>
          </label>

          <label className="space-y-1 font-semibold text-navy">
            <span>Transition Note / Reason</span>
            <input
              type="text"
              value={transitionReason}
              onChange={(e) => setTransitionReason(e.target.value)}
              placeholder="Required for Resolved, Closed, Reopen, or Cancel..."
              className="block h-9 min-w-[260px] rounded-xl border border-navy/15 bg-frost/60 px-3 text-navy"
            />
          </label>

          <button
            type="button"
            disabled={validNextStatuses.length === 0}
            onClick={() => {
              setTransitionError(null);
              const res = transitionIncidentStatus({
                incidentId: incident.id,
                nextStatus: nextTarget,
                actorName,
                resolutionNote: transitionReason,
                reasonText: transitionReason,
                pendingApprovalCount,
              });
              if (!res.ok) {
                setTransitionError(res.reason ?? 'Transition blocked.');
              } else {
                setTransitionReason('');
              }
            }}
            className="btn-primary h-9 text-xs disabled:opacity-45"
          >
            Apply Transition
          </button>
        </div>

        <div className="flex items-end gap-2">
          <label className="space-y-1 font-semibold text-navy">
            <span>Assign Operator</span>
            <select
              aria-label="Assign incident owner"
              value={selectedOperator}
              onChange={(e) => setSelectedOperator(e.target.value)}
              className="block h-9 rounded-xl border border-navy/15 bg-frost/60 px-3 font-semibold text-navy"
            >
              {SIMULATED_OPERATORS.map((op) => (
                <option key={op} value={op}>
                  {op}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={() => assignIncidentOperator(incident.id, selectedOperator, actorName)}
            className="h-9 rounded-xl border border-navy/15 bg-surface px-3 font-semibold text-navy hover:bg-powder-soft"
          >
            Assign Owner
          </button>
        </div>
      </div>

      {transitionError ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-2xl border border-coral-deep/35 bg-coral-soft/60 px-4 py-3 text-xs font-semibold text-coral-ink"
        >
          <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{transitionError}</span>
        </div>
      ) : null}

      <Tabs defaultValue={initialTab} className="space-y-4">
        <TabsList className="flex w-full flex-wrap justify-start gap-1 rounded-2xl bg-surface p-1.5">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="timeline">Incident Timeline ({incident.timeline.length})</TabsTrigger>
          <TabsTrigger value="entities">Related Entities</TabsTrigger>
          <TabsTrigger value="conversations">
            Voice Conversations ({linkedCalls.length})
          </TabsTrigger>
          <TabsTrigger value="recovery">Recovery Plan</TabsTrigger>
          <TabsTrigger value="approvals">Approvals ({relatedApprovals.length})</TabsTrigger>
          <TabsTrigger value="notes">Internal Notes ({incident.internalNotes.length})</TabsTrigger>
          <TabsTrigger value="root-cause">Root Cause Review</TabsTrigger>
          <TabsTrigger value="resolution">Resolution Summary</TabsTrigger>
          <TabsTrigger value="activity">Activity History</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-5">
          <IncidentIntelligencePanel intelligence={incident.intelligence} />

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="fv-card space-y-3 p-5 text-xs">
              <h2 className="font-display text-lg font-semibold text-navy">
                Incident Details &amp; Impact
              </h2>
              <p className="leading-relaxed text-navy-muted">{incident.description}</p>
              <dl className="grid grid-cols-2 gap-3 rounded-xl border border-navy/10 bg-frost/60 p-3.5">
                <div>
                  <dt className="text-navy-muted">Operational Impact</dt>
                  <dd className="font-semibold text-navy">{incident.operationalImpact}</dd>
                </div>
                <div>
                  <dt className="text-navy-muted">Active Escalations</dt>
                  <dd className="font-semibold text-navy">{relatedEscalations.length}</dd>
                </div>
              </dl>
            </div>

            <div className="fv-card space-y-3 p-5 text-xs">
              <h2 className="font-display text-lg font-semibold text-navy">
                Linked Evidence &amp; Verification
              </h2>
              {incident.evidence.length === 0 ? (
                <p className="text-navy-muted">No attached voice or telemetry evidence items.</p>
              ) : (
                <ul className="space-y-2">
                  {incident.evidence.map((ev) => (
                    <li key={ev.id} className="rounded-xl border border-navy/10 bg-frost/60 p-3">
                      <div className="flex justify-between gap-2 font-semibold text-navy">
                        <span>{ev.label}</span>
                        <StatusBadge tone={ev.verifiedRecord ? 'success' : 'powder'}>
                          {ev.verifiedRecord ? 'Verified Mock' : 'Reported'}
                        </StatusBadge>
                      </div>
                      <p className="mt-1 text-navy-muted">{ev.summary}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="timeline">
          <IncidentTimeline events={incident.timeline} />
        </TabsContent>

        <TabsContent value="entities">
          <div className="grid grid-cols-1 gap-4 text-xs md:grid-cols-2 lg:grid-cols-3">
            <div className="fv-card space-y-2 p-4">
              <strong className="font-display text-base font-semibold text-navy">Vehicle</strong>
              {linkedVehicle ? (
                <>
                  <p className="font-mono font-bold text-navy">
                    {linkedVehicle.registrationNumber}
                  </p>
                  <p className="text-navy-muted">
                    {linkedVehicle.vehicleType} · Status: {linkedVehicle.status}
                  </p>
                  <div className="flex gap-2">
                    <Link
                      to={`/app/fleet/${linkedVehicle.id}`}
                      className="font-semibold text-powder-deep hover:underline"
                    >
                      Vehicle Profile →
                    </Link>
                    <Link
                      to={`/app/tracking/vehicles/${linkedVehicle.id}`}
                      className="font-semibold text-navy hover:underline"
                    >
                      Live Tracker →
                    </Link>
                  </div>
                </>
              ) : (
                <p className="text-navy-muted">{incident.vehicleReg ?? 'Unlinked'}</p>
              )}
            </div>

            <div className="fv-card space-y-2 p-4">
              <strong className="font-display text-base font-semibold text-navy">Driver</strong>
              {linkedDriver ? (
                <>
                  <p className="font-bold text-navy">{linkedDriver.fullName}</p>
                  <p className="text-navy-muted">
                    {linkedDriver.preferredLanguage} · {linkedDriver.availability}
                  </p>
                  <Link
                    to={`/app/drivers/${linkedDriver.id}`}
                    className="inline-flex items-center gap-1 font-semibold text-powder-deep hover:underline"
                  >
                    Driver Profile <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </Link>
                </>
              ) : (
                <p className="text-navy-muted">{incident.driverName ?? 'Unassigned'}</p>
              )}
            </div>

            <div className="fv-card space-y-2 p-4">
              <strong className="font-display text-base font-semibold text-navy">
                Shipment / Trip / Depot
              </strong>
              {linkedShipment ? (
                <Link
                  to={`/app/shipments/${linkedShipment.id}`}
                  className="block font-mono font-bold text-powder-deep hover:underline"
                >
                  {linkedShipment.id} ({linkedShipment.status}) →
                </Link>
              ) : (
                <p className="text-navy-muted">Shipment: {incident.shipmentId ?? 'Unlinked'}</p>
              )}
              {linkedTrip ? (
                <Link
                  to={`/app/trips/${linkedTrip.id}`}
                  className="block font-mono font-semibold text-navy hover:underline"
                >
                  Trip {linkedTrip.id} ({linkedTrip.status}) →
                </Link>
              ) : null}
              {linkedWarehouse ? (
                <Link
                  to={`/app/warehouses/${linkedWarehouse.id}`}
                  className="block font-semibold text-navy hover:underline"
                >
                  Depot: {linkedWarehouse.name} →
                </Link>
              ) : null}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="conversations">
          {linkedCalls.length === 0 ? (
            <EmptyState
              title="No linked voice conversations"
              description="Simulated inbound or outbound calls matching this shipment or vehicle appear here."
            />
          ) : (
            <div className="space-y-3">
              {linkedCalls.map((call) => (
                <div
                  key={call.id}
                  className="fv-card flex flex-wrap items-center justify-between gap-3 p-4 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <span className="grid h-9 w-9 place-items-center rounded-xl bg-powder-soft text-navy">
                      <PhoneCall className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <strong className="text-sm text-navy">
                        {call.id} · {call.callerName} ({call.language})
                      </strong>
                      <p className="text-navy-muted">
                        {call.purpose} · {call.summary.mainIssue}
                      </p>
                    </div>
                  </div>
                  <Link to={`/app/conversations/${call.id}`} className="btn-primary text-xs">
                    Inspect Transcript
                  </Link>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="recovery">
          <RecoveryPlanBuilder
            incident={incident}
            options={recoveryOptions}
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
        </TabsContent>

        <TabsContent value="approvals">
          <ApprovalQueue
            requests={relatedApprovals}
            currentRole={currentRole}
            onDecide={(approvalId, action, reasonOrNote) =>
              decideApproval({
                approvalId,
                action,
                decidedBy: actorName,
                role: currentRole,
                reasonOrNote,
              })
            }
          />
        </TabsContent>

        <TabsContent value="notes">
          <div className="fv-card space-y-4 p-5 text-xs">
            <h2 className="font-display text-lg font-semibold text-navy">Internal Notes</h2>
            <div className="flex gap-2">
              <input
                type="text"
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                aria-label="Add internal incident note"
                placeholder="Add dispatcher coordination note (Simulated)..."
                className="min-h-[38px] flex-1 rounded-xl border border-navy/15 bg-frost/60 px-3 text-navy"
              />
              <button
                type="button"
                onClick={() => {
                  if (!noteInput.trim()) return;
                  addIncidentNote(incident.id, actorName, noteInput);
                  setNoteInput('');
                }}
                className="btn-primary gap-1.5 text-xs"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                Add Note
              </button>
            </div>
            {incident.internalNotes.length === 0 ? (
              <p className="text-navy-muted">No internal notes recorded yet.</p>
            ) : (
              <ul className="space-y-2">
                {incident.internalNotes.map((n) => (
                  <li key={n.id} className="rounded-xl border border-navy/10 bg-frost/60 p-3">
                    <div className="flex justify-between font-bold text-navy">
                      <span>{n.author}</span>
                      <span className="font-mono text-[10px] text-navy-muted">{n.timestamp}</span>
                    </div>
                    <p className="mt-1 text-navy-muted">{n.body}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </TabsContent>

        <TabsContent value="root-cause">
          <RootCauseReviewForm
            review={incident.rootCauseReview}
            onSaveReview={(vals) => updateRootCauseReview(incident.id, vals)}
          />
        </TabsContent>

        <TabsContent value="resolution">
          <ResolutionChecklist
            status={incident.status}
            summary={incident.resolutionSummary}
            pendingApprovalCount={pendingApprovalCount}
            onToggleChecklistItem={(itemId) => toggleResolutionChecklistItem(incident.id, itemId)}
            onCloseIncident={(vals) =>
              closeIncidentWithSummary(incident.id, vals, actorName, pendingApprovalCount)
            }
            onReopenIncident={(reason) =>
              transitionIncidentStatus({
                incidentId: incident.id,
                nextStatus: 'Reopened',
                actorName,
                reasonText: reason,
              })
            }
          />
        </TabsContent>

        <TabsContent value="activity">
          <div className="fv-card space-y-3 p-5 text-xs">
            <h2 className="font-display text-lg font-semibold text-navy">
              Assignment History &amp; Operational Trail
            </h2>
            <ul className="space-y-2">
              {incident.assignmentHistory.map((ah, i) => (
                <li
                  key={`${ah.operatorName}-${i}`}
                  className="rounded-xl border border-navy/10 bg-frost/60 p-3"
                >
                  <strong className="text-navy">{ah.operatorName}</strong> ({ah.role}) assigned by{' '}
                  {ah.assignedBy} at {ah.assignedAt}
                </li>
              ))}
            </ul>
          </div>
        </TabsContent>
      </Tabs>
    </PageContainer>
  );
}
