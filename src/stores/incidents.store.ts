import { create } from 'zustand';
import { INITIAL_INCIDENT_PLAYBOOKS } from '@/data/incidentPlaybooks.mock';
import {
  INITIAL_ENTERPRISE_INCIDENTS,
  INITIAL_ESCALATIONS,
  INITIAL_SLA_POLICIES,
} from '@/data/incidents.mock';
import { INITIAL_RECOVERY_PLANS } from '@/data/recoveryPlans.mock';
import type {
  IncidentFormValues,
  ResolutionClosureFormValues,
  RootCauseFormValues,
} from '@/schemas/incident.schema';
import type { RecoveryActionStepValues } from '@/schemas/recovery.schema';
import { computeIncidentScenarioStep } from '@/services/incidentSimulation.service';
import {
  DEFAULT_REFERENCE_NOW_MS,
  findPotentialDuplicateIncidents,
  validateIncidentTransition,
} from '@/services/mockIncident.service';
import { canExecuteRecoveryAction } from '@/services/mockRecovery.service';
import type { ApprovalRequest } from '@/types/approval.types';
import type {
  Escalation,
  EscalationReason,
  Incident,
  IncidentEvent,
  IncidentEvidence,
  IncidentLifecycleStatus,
  IncidentSimulationScenarioId,
  IncidentSimulationState,
  SLAPolicy,
} from '@/types/incident.types';
import type { IncidentPlaybook } from '@/types/playbook.types';
import type { RecoveryAction, RecoveryOption, RecoveryPlan } from '@/types/recovery.types';
import { useDashboardStore } from './dashboard.store';

function cloneIncidents(): Incident[] {
  return INITIAL_ENTERPRISE_INCIDENTS.map((inc) => ({
    ...inc,
    assignmentHistory: inc.assignmentHistory.map((a) => ({ ...a })),
    relatedApprovalIds: [...inc.relatedApprovalIds],
    internalNotes: inc.internalNotes.map((n) => ({ ...n })),
    evidence: inc.evidence.map((e) => ({ ...e })),
    timeline: inc.timeline.map((t) => ({ ...t })),
    intelligence: {
      ...inc.intelligence,
      reportedFacts: [...inc.intelligence.reportedFacts],
      verifiedRecords: [...inc.intelligence.verifiedRecords],
      assumptions: [...inc.intelligence.assumptions],
      missingInformation: [...inc.intelligence.missingInformation],
      potentialContributingFactors: [...inc.intelligence.potentialContributingFactors],
      suggestedNextSteps: [...inc.intelligence.suggestedNextSteps],
      simulatedRecommendations: [...inc.intelligence.simulatedRecommendations],
      requiredApprovals: [...inc.intelligence.requiredApprovals],
    },
    rootCauseReview: {
      ...inc.rootCauseReview,
      possibleContributingFactors: [...inc.rootCauseReview.possibleContributingFactors],
    },
    resolutionSummary: {
      ...inc.resolutionSummary,
      completedRecoveryActions: [...inc.resolutionSummary.completedRecoveryActions],
      outstandingActions: [...inc.resolutionSummary.outstandingActions],
      approvalHistoryNotes: [...inc.resolutionSummary.approvalHistoryNotes],
      verificationChecklist: inc.resolutionSummary.verificationChecklist.map((c) => ({ ...c })),
    },
  }));
}

function cloneRecoveryPlans(): RecoveryPlan[] {
  return INITIAL_RECOVERY_PLANS.map((p) => ({
    ...p,
    assignedOperators: [...p.assignedOperators],
    requiredToolIds: [...p.requiredToolIds],
    requiredApprovalIds: [...p.requiredApprovalIds],
    actions: p.actions.map((a) => ({
      ...a,
      prerequisiteActionIds: [...a.prerequisiteActionIds],
    })),
  }));
}

function cloneEscalations(): Escalation[] {
  return INITIAL_ESCALATIONS.map((e) => ({ ...e, notes: [...e.notes] }));
}

function clonePlaybooks(): IncidentPlaybook[] {
  return INITIAL_INCIDENT_PLAYBOOKS.map((pb) => ({
    ...pb,
    triggerConditions: [...pb.triggerConditions],
    requiredInformation: [...pb.requiredInformation],
    verificationSteps: [...pb.verificationSteps],
    recommendedActions: [...pb.recommendedActions],
    requiredToolIds: [...pb.requiredToolIds],
    approvalRequirements: [...pb.approvalRequirements],
    mandatorySafetyLocks: [...pb.mandatorySafetyLocks],
    escalationConditions: [...pb.escalationConditions],
    completionChecklist: [...pb.completionChecklist],
  }));
}

function clonePolicies(): SLAPolicy[] {
  return INITIAL_SLA_POLICIES.map((p) => ({ ...p }));
}

function mapToControlTowerStatus(
  status: IncidentLifecycleStatus,
): 'Open' | 'Acknowledged' | 'In Recovery' | 'Resolved' {
  if (status === 'Resolved' || status === 'Closed' || status === 'Cancelled') return 'Resolved';
  if (status === 'Recovery in progress') return 'In Recovery';
  if (
    status === 'Acknowledged' ||
    status === 'Under investigation' ||
    status === 'Recovery plan proposed' ||
    status === 'Awaiting approval'
  ) {
    return 'Acknowledged';
  }
  return 'Open';
}

function syncIncidentToDashboard(inc: Incident): void {
  const ctStatus = mapToControlTowerStatus(inc.status);
  useDashboardStore.setState((state) => {
    const exists = state.incidents.some((item) => item.id === inc.id);
    if (!exists) return state;
    return {
      incidents: state.incidents.map((item) =>
        item.id === inc.id
          ? {
              ...item,
              assignedOperator: inc.assignedOperator,
              status: ctStatus,
              severity: inc.severity === 'Informational' ? 'Low' : inc.severity,
              summary: inc.description,
            }
          : item,
      ),
    };
  });
}

const DEFAULT_SIMULATION: IncidentSimulationState = {
  status: 'idle',
  activeScenario: 'breakdown_approved',
  tick: 0,
  stepIndex: 0,
  lastEventSummary: 'Ready to run deterministic incident scenarios (Simulated).',
};

export interface IncidentsStoreState {
  incidents: Incident[];
  recoveryPlans: RecoveryPlan[];
  escalations: Escalation[];
  playbooks: IncidentPlaybook[];
  slaPolicies: SLAPolicy[];
  selectedIncidentId: string | null;
  simulation: IncidentSimulationState;
  lastUpdatedLabel: string;

  selectIncident: (id: string | null) => void;

  createIncident: (
    workspaceId: string,
    values: IncidentFormValues,
    options?: {
      isDraft?: boolean;
      actorName?: string;
      vehicleReg?: string | null;
      driverName?: string | null;
      customId?: string;
    },
  ) => { incident: Incident; duplicateMatches: Incident[] };

  updateIncident: (
    incidentId: string,
    values: IncidentFormValues,
    actorName: string,
    extras?: { vehicleReg?: string | null; driverName?: string | null },
  ) => void;

  transitionIncidentStatus: (params: {
    incidentId: string;
    nextStatus: IncidentLifecycleStatus;
    actorName: string;
    resolutionNote?: string;
    reasonText?: string;
    pendingApprovalCount?: number;
    triggeredSolelyByAiRecommendation?: boolean;
  }) => { ok: boolean; reason?: string };

  assignIncidentOperator: (
    incidentId: string,
    operatorName: string,
    assignedBy: string,
    role?: string,
  ) => void;

  addIncidentNote: (incidentId: string, author: string, body: string) => void;
  addIncidentEvidence: (incidentId: string, evidence: Omit<IncidentEvidence, 'id'>) => void;
  appendTimelineEvent: (event: Omit<IncidentEvent, 'id'>) => void;
  syncActionStatusOnApproval: (
    approvalId: string,
    outcome: 'Approved' | 'Rejected' | 'Revision requested',
  ) => void;
  updateRootCauseReview: (incidentId: string, values: RootCauseFormValues) => void;
  toggleResolutionChecklistItem: (incidentId: string, itemId: string) => void;

  closeIncidentWithSummary: (
    incidentId: string,
    values: ResolutionClosureFormValues,
    actorName: string,
    pendingApprovalCount: number,
  ) => { ok: boolean; reason?: string };

  createOrUpdateRecoveryPlan: (
    workspaceId: string,
    incidentId: string,
    option: RecoveryOption,
    actorName: string,
  ) => RecoveryPlan;
  addRecoveryActionStep: (planId: string, step: RecoveryActionStepValues) => void;
  removeRecoveryActionStep: (planId: string, actionId: string) => void;
  reorderRecoveryActionStep: (planId: string, actionId: string, direction: 'up' | 'down') => void;
  executeRecoveryActionStep: (
    planId: string,
    actionId: string,
    approvals: ReadonlyArray<ApprovalRequest>,
    actorName: string,
  ) => { ok: boolean; reason?: string };

  createEscalation: (
    workspaceId: string,
    params: {
      incidentId: string;
      incidentTitle: string;
      reason: EscalationReason;
      ownerName: string;
      ownerRole: string;
      escalatedToRole: string;
      reviewDeadlineTimestamp: string;
      note: string;
    },
  ) => Escalation;
  acknowledgeEscalation: (escalationId: string, ownerName: string) => void;
  resolveEscalation: (escalationId: string, operatorName: string, note: string) => void;
  reassignEscalation: (
    escalationId: string,
    ownerName: string,
    escalatedToRole: string,
    deadline: string,
    note: string,
  ) => void;

  duplicatePlaybook: (playbookId: string, workspaceId: string) => IncidentPlaybook | null;
  updatePlaybook: (
    playbookId: string,
    patch: {
      name: string;
      description: string;
      recommendedActions: string[];
      escalationConditions: string[];
    },
  ) => void;

  updateSLAPolicy: (policyId: string, ackMin: number, resMin: number) => void;

  startSimulation: () => void;
  pauseSimulation: () => void;
  resumeSimulation: () => void;
  setScenario: (scenarioId: IncidentSimulationScenarioId) => void;
  advanceSimulationStep: (workspaceId: string) => void;
  resetSimulation: () => void;

  refreshIncidents: () => void;
  resetIncidentsStore: () => void;
}

export const useIncidentsStore = create<IncidentsStoreState>((set, get) => ({
  incidents: cloneIncidents(),
  recoveryPlans: cloneRecoveryPlans(),
  escalations: cloneEscalations(),
  playbooks: clonePlaybooks(),
  slaPolicies: clonePolicies(),
  selectedIncidentId: 'INC-904',
  simulation: { ...DEFAULT_SIMULATION },
  lastUpdatedLabel: 'Seeded snapshot',

  selectIncident: (id) => set({ selectedIncidentId: id }),

  createIncident: (workspaceId, values, options) => {
    const existing = get().incidents;
    const duplicateMatches = findPotentialDuplicateIncidents(existing, workspaceId, {
      shipmentId: values.shipmentId || null,
      vehicleId: values.vehicleId || null,
      category: values.category,
    });

    const incId = options?.customId ?? `INC-${Math.floor(1000 + Math.random() * 8999)}`;
    const nowTime = options?.isDraft ? 'Draft saved' : values.reportedTimestamp;
    const actor = options?.actorName ?? values.assignedOperator;
    const initialStatus: IncidentLifecycleStatus = options?.isDraft ? 'Detected' : 'Reported';

    const created: Incident = {
      id: incId,
      workspaceId,
      title: values.title.trim(),
      category: values.category,
      severity: values.severity,
      status: initialStatus,
      region: values.region,
      description: values.description.trim(),
      reportedLocation: values.reportedLocation.trim(),
      reportedTimestamp: nowTime,
      reportedMinutesAgo: 1,
      createdTimestampMs: DEFAULT_REFERENCE_NOW_MS,
      lastUpdatedTimestamp: 'Just now (Simulated)',
      source: values.source,
      verifiedByOperator: values.source === 'Manual operator report',
      assignedOperator: values.assignedOperator.trim() || 'Unassigned',
      assignmentHistory: [
        {
          operatorName: values.assignedOperator.trim() || 'Unassigned',
          assignedAt: 'Just now',
          assignedBy: actor,
          role: 'Dispatcher',
        },
      ],
      vehicleId: values.vehicleId?.trim() || null,
      vehicleReg: options?.vehicleReg ?? null,
      driverId: values.driverId?.trim() || null,
      driverName: options?.driverName ?? null,
      shipmentId: values.shipmentId?.trim() || null,
      tripId: values.tripId?.trim() || null,
      warehouseId: values.warehouseId?.trim() || null,
      conversationId: null,
      recoveryPlanId: null,
      relatedApprovalIds: [],
      operationalImpact: values.operationalImpact.trim(),
      supportingNotes: values.supportingNotes?.trim() ?? '',
      internalNotes: [],
      evidence: [],
      timeline: [
        {
          id: `evt-${incId}-1`,
          incidentId: incId,
          timestamp: 'Just now (Simulated)',
          eventType: options?.isDraft ? 'Draft incident saved' : 'Incident created',
          actor,
          source: values.source,
          description: values.description.trim(),
          previousStatus: null,
          updatedStatus: initialStatus,
          actionOutcome: 'Completed',
          relatedToolExecutionId: null,
          relatedApprovalId: null,
        },
      ],
      intelligence: {
        incidentSummary: `${values.category} reported near ${values.reportedLocation}.`,
        reportedFacts: [values.description.trim()],
        verifiedRecords: [
          values.shipmentId ? `Linked shipment: ${values.shipmentId}` : 'Shipment not linked yet',
          options?.vehicleReg ? `Linked vehicle: ${options.vehicleReg}` : 'Vehicle not linked yet',
        ],
        assumptions: ['Initial triage classification awaits operator verification.'],
        missingInformation: ['Confirm recovery requirement before executing dispatch.'],
        potentialContributingFactors: ['Operational transit / depot conditions'],
        affectedShipmentSummary: values.shipmentId ?? 'Unlinked',
        affectedVehicleSummary: options?.vehicleReg ?? 'Unlinked',
        deliveryImpact: values.operationalImpact.trim(),
        customerImpact: 'Pending review',
        suggestedNextSteps: ['Review incident evidence and select recovery option if needed.'],
        simulatedRecommendations: ['Acknowledge incident and assign owner if Unassigned.'],
        recommendedEscalation:
          values.severity === 'Critical' ? 'Review Critical SLA target (10m ack / 90m res).' : null,
        requiredApprovals: [],
      },
      rootCauseReview: {
        incidentSummary: values.title.trim(),
        confirmedCause: '',
        possibleContributingFactors: [],
        supportingEvidence: values.description.trim(),
        operationalImpact: values.operationalImpact.trim(),
        correctiveActions: '',
        preventiveActions: '',
        assignedReviewer: values.assignedOperator.trim() || 'Unassigned',
        reviewStatus: 'Pending Investigation',
        reviewedAt: null,
        humanReviewedConclusion: false,
      },
      resolutionSummary: {
        finalDescription: '',
        completedRecoveryActions: [],
        outstandingActions: ['Verify issue resolution before closing'],
        resolvedAtTimestamp: null,
        resolvedElapsedMinutes: null,
        relatedShipmentOutcome: 'Monitoring',
        relatedVehicleOutcome: 'Monitoring',
        finalOperationalImpact: values.operationalImpact.trim(),
        approvalHistoryNotes: [],
        verificationChecklist: [
          {
            id: `chk-${incId}-1`,
            label: 'Verify operational issue resolved',
            checked: false,
            required: true,
          },
        ],
        followUpRequirements: '',
      },
      isDraft: Boolean(options?.isDraft),
    };

    set((state) => ({
      incidents: [created, ...state.incidents],
      selectedIncidentId: created.id,
      lastUpdatedLabel: `Created ${created.id} (Simulated)`,
    }));

    return { incident: created, duplicateMatches };
  },

  updateIncident: (incidentId, values, actorName, extras) => {
    set((state) => ({
      incidents: state.incidents.map((inc) => {
        if (inc.id !== incidentId) return inc;
        const updated: Incident = {
          ...inc,
          title: values.title.trim(),
          category: values.category,
          severity: values.severity,
          region: values.region,
          description: values.description.trim(),
          reportedLocation: values.reportedLocation.trim(),
          reportedTimestamp: values.reportedTimestamp.trim(),
          shipmentId: values.shipmentId?.trim() || null,
          tripId: values.tripId?.trim() || null,
          vehicleId: values.vehicleId?.trim() || null,
          vehicleReg: extras?.vehicleReg !== undefined ? extras.vehicleReg : inc.vehicleReg,
          driverId: values.driverId?.trim() || null,
          driverName: extras?.driverName !== undefined ? extras.driverName : inc.driverName,
          warehouseId: values.warehouseId?.trim() || null,
          source: values.source,
          assignedOperator: values.assignedOperator.trim(),
          operationalImpact: values.operationalImpact.trim(),
          supportingNotes: values.supportingNotes?.trim() ?? '',
          lastUpdatedTimestamp: 'Just now (Simulated)',
          isDraft: false,
          timeline: [
            ...inc.timeline,
            {
              id: `evt-${incidentId}-${Date.now()}`,
              incidentId,
              timestamp: 'Just now (Simulated)',
              eventType: 'Incident details updated',
              actor: actorName,
              source: 'Operator Action',
              description: `Updated category (${values.category}), severity (${values.severity}), and operational notes.`,
              previousStatus: inc.status,
              updatedStatus: inc.status,
              actionOutcome: 'Completed',
              relatedToolExecutionId: null,
              relatedApprovalId: null,
            },
          ],
        };
        syncIncidentToDashboard(updated);
        return updated;
      }),
      lastUpdatedLabel: `Updated ${incidentId} (Simulated)`,
    }));
  },

  transitionIncidentStatus: ({
    incidentId,
    nextStatus,
    actorName,
    resolutionNote,
    reasonText,
    pendingApprovalCount,
    triggeredSolelyByAiRecommendation,
  }) => {
    const inc = get().incidents.find((i) => i.id === incidentId);
    if (!inc) return { ok: false, reason: 'Incident not found.' };

    const check = validateIncidentTransition({
      from: inc.status,
      to: nextStatus,
      resolutionNote,
      reasonText,
      pendingApprovalCount,
      triggeredSolelyByAiRecommendation,
    });
    if (!check.allowed) {
      return { ok: false, reason: check.reason };
    }

    set((state) => ({
      incidents: state.incidents.map((item) => {
        if (item.id !== incidentId) return item;
        const nextResolutionSummary =
          nextStatus === 'Resolved' || nextStatus === 'Closed'
            ? {
                ...item.resolutionSummary,
                finalDescription: resolutionNote?.trim() || item.resolutionSummary.finalDescription,
                resolvedAtTimestamp:
                  item.resolutionSummary.resolvedAtTimestamp ?? 'Just now (Simulated)',
                resolvedElapsedMinutes:
                  item.resolutionSummary.resolvedElapsedMinutes ?? item.reportedMinutesAgo,
              }
            : nextStatus === 'Reopened'
              ? {
                  ...item.resolutionSummary,
                  reopenedReason: reasonText?.trim(),
                }
              : item.resolutionSummary;

        const nextInc: Incident = {
          ...item,
          status: nextStatus,
          lastUpdatedTimestamp: 'Just now (Simulated)',
          cancellationReason:
            nextStatus === 'Cancelled' ? reasonText?.trim() : item.cancellationReason,
          resolutionSummary: nextResolutionSummary,
          timeline: [
            ...item.timeline,
            {
              id: `evt-${incidentId}-${Date.now()}`,
              incidentId,
              timestamp: 'Just now (Simulated)',
              eventType: `Status changed to ${nextStatus}`,
              actor: actorName,
              source: 'Operator Action',
              description:
                reasonText?.trim() ||
                resolutionNote?.trim() ||
                `Lifecycle status moved ${item.status} -> ${nextStatus}.`,
              previousStatus: item.status,
              updatedStatus: nextStatus,
              actionOutcome: 'Completed',
              relatedToolExecutionId: null,
              relatedApprovalId: null,
            },
          ],
        };
        syncIncidentToDashboard(nextInc);
        return nextInc;
      }),
      lastUpdatedLabel: `${incidentId} -> ${nextStatus}`,
    }));

    return { ok: true };
  },

  assignIncidentOperator: (incidentId, operatorName, assignedBy, role = 'Dispatcher') => {
    set((state) => ({
      incidents: state.incidents.map((inc) => {
        if (inc.id !== incidentId) return inc;
        const nextInc: Incident = {
          ...inc,
          assignedOperator: operatorName,
          lastUpdatedTimestamp: 'Just now (Simulated)',
          assignmentHistory: [
            ...inc.assignmentHistory,
            { operatorName, assignedAt: 'Just now', assignedBy, role },
          ],
          timeline: [
            ...inc.timeline,
            {
              id: `evt-${incidentId}-assign-${Date.now()}`,
              incidentId,
              timestamp: 'Just now (Simulated)',
              eventType: 'Operator assigned',
              actor: assignedBy,
              source: 'Operator Action',
              description: `Assigned incident ownership to ${operatorName}.`,
              previousStatus: inc.status,
              updatedStatus: inc.status,
              actionOutcome: 'Completed',
              relatedToolExecutionId: null,
              relatedApprovalId: null,
            },
          ],
        };
        syncIncidentToDashboard(nextInc);
        return nextInc;
      }),
    }));
  },

  addIncidentNote: (incidentId, author, body) => {
    const clean = body.trim();
    if (!clean) return;
    set((state) => ({
      incidents: state.incidents.map((inc) =>
        inc.id === incidentId
          ? {
              ...inc,
              lastUpdatedTimestamp: 'Just now (Simulated)',
              internalNotes: [
                ...inc.internalNotes,
                {
                  id: `note-${Date.now()}`,
                  author,
                  timestamp: 'Just now (Simulated)',
                  body: clean,
                },
              ],
            }
          : inc,
      ),
    }));
  },

  addIncidentEvidence: (incidentId, evidence) => {
    set((state) => ({
      incidents: state.incidents.map((inc) =>
        inc.id === incidentId
          ? {
              ...inc,
              evidence: [...inc.evidence, { ...evidence, id: `ev-${Date.now()}` }],
            }
          : inc,
      ),
    }));
  },

  appendTimelineEvent: (event) => {
    set((state) => ({
      incidents: state.incidents.map((inc) =>
        inc.id === event.incidentId
          ? {
              ...inc,
              lastUpdatedTimestamp: 'Just now (Simulated)',
              timeline: [
                ...inc.timeline,
                { ...event, id: `evt-${Date.now()}-${inc.timeline.length}` },
              ],
            }
          : inc,
      ),
    }));
  },

  syncActionStatusOnApproval: (approvalId, outcome) => {
    set((state) => ({
      recoveryPlans: state.recoveryPlans.map((plan) => ({
        ...plan,
        actions: plan.actions.map((act) => {
          if (act.requiredApprovalId !== approvalId) return act;
          return {
            ...act,
            status:
              outcome === 'Approved'
                ? 'Approved'
                : outcome === 'Rejected'
                  ? 'Rejected'
                  : 'Awaiting approval',
            outcomeNote:
              outcome === 'Approved'
                ? `Approval ${approvalId} granted — ready to execute simulated recovery action.`
                : outcome === 'Rejected'
                  ? `Blocked: ${approvalId} was rejected by human reviewer.`
                  : `Revision requested on ${approvalId}.`,
          };
        }),
      })),
    }));
  },

  updateRootCauseReview: (incidentId, values) => {
    set((state) => ({
      incidents: state.incidents.map((inc) =>
        inc.id === incidentId
          ? {
              ...inc,
              rootCauseReview: {
                ...inc.rootCauseReview,
                confirmedCause: values.confirmedCause,
                reviewStatus: values.reviewStatus,
                supportingEvidence: values.supportingEvidence,
                operationalImpact: values.operationalImpact,
                correctiveActions: values.correctiveActions,
                preventiveActions: values.preventiveActions,
                assignedReviewer: values.assignedReviewer,
                reviewedAt: 'Just now (Simulated)',
                humanReviewedConclusion: values.reviewStatus === 'Human Reviewed',
              },
              lastUpdatedTimestamp: 'Just now (Simulated)',
            }
          : inc,
      ),
    }));
  },

  toggleResolutionChecklistItem: (incidentId, itemId) => {
    set((state) => ({
      incidents: state.incidents.map((inc) =>
        inc.id === incidentId
          ? {
              ...inc,
              resolutionSummary: {
                ...inc.resolutionSummary,
                verificationChecklist: inc.resolutionSummary.verificationChecklist.map((chk) =>
                  chk.id === itemId ? { ...chk, checked: !chk.checked } : chk,
                ),
              },
            }
          : inc,
      ),
    }));
  },

  closeIncidentWithSummary: (incidentId, values, actorName, pendingApprovalCount) => {
    const inc = get().incidents.find((i) => i.id === incidentId);
    if (!inc) return { ok: false, reason: 'Incident not found.' };

    const uncheckedRequired = inc.resolutionSummary.verificationChecklist.filter(
      (c) => c.required && !c.checked,
    );
    if (uncheckedRequired.length > 0) {
      return {
        ok: false,
        reason: `Complete all required resolution verification checks (${uncheckedRequired.map((u) => u.label).join(', ')}) before closing.`,
      };
    }

    const res = get().transitionIncidentStatus({
      incidentId,
      nextStatus: 'Closed',
      actorName,
      resolutionNote: values.finalDescription,
      pendingApprovalCount,
    });
    if (!res.ok) return res;

    set((state) => ({
      incidents: state.incidents.map((item) =>
        item.id === incidentId
          ? {
              ...item,
              resolutionSummary: {
                ...item.resolutionSummary,
                finalDescription: values.finalDescription.trim(),
                relatedShipmentOutcome: values.relatedShipmentOutcome.trim(),
                relatedVehicleOutcome: values.relatedVehicleOutcome.trim(),
                finalOperationalImpact: values.finalOperationalImpact.trim(),
                followUpRequirements: values.followUpRequirements?.trim() ?? '',
                resolvedAtTimestamp:
                  item.resolutionSummary.resolvedAtTimestamp ?? 'Just now (Simulated)',
              },
            }
          : item,
      ),
    }));
    return { ok: true };
  },

  createOrUpdateRecoveryPlan: (workspaceId, incidentId, option, actorName) => {
    const existing = get().recoveryPlans.find((p) => p.incidentId === incidentId);
    const planId = existing?.id ?? `REC-${Math.floor(400 + Math.random() * 599)}`;

    const generatedActions: RecoveryAction[] = existing
      ? existing.actions
      : [
          {
            id: `ACT-${planId}-1`,
            stepOrder: 1,
            title: `Prepare ${option.optionType} resources`,
            description: option.description,
            assignedOperator: actorName,
            requiredToolId: 'prepare_recovery_plan',
            requiredApprovalId: null,
            prerequisiteActionIds: [],
            status: 'Proposed',
            executionRecordId: null,
            outcomeNote: 'Step added from selected recovery option.',
          },
        ];

    const plan: RecoveryPlan = {
      id: planId,
      workspaceId,
      incidentId,
      objective: option.title,
      selectedOptionId: option.id,
      actions: generatedActions,
      assignedOperators: [actorName],
      requiredToolIds: existing?.requiredToolIds ?? ['prepare_recovery_plan'],
      requiredApprovalIds: existing?.requiredApprovalIds ?? [],
      estimatedCompletionTime: `${option.estimatedDelayMinutes} mins (Simulated)`,
      estimatedCostInr: option.estimatedCostInr,
      expectedOperationalOutcome: option.estimatedOperationalImpact,
      createdAt: existing?.createdAt ?? 'Just now (Simulated)',
      updatedAt: 'Just now (Simulated)',
    };

    set((state) => ({
      recoveryPlans: existing
        ? state.recoveryPlans.map((p) => (p.id === existing.id ? plan : p))
        : [plan, ...state.recoveryPlans],
      incidents: state.incidents.map((inc) =>
        inc.id === incidentId
          ? {
              ...inc,
              recoveryPlanId: plan.id,
              status:
                inc.status === 'Detected' ||
                inc.status === 'Reported' ||
                inc.status === 'Acknowledged' ||
                inc.status === 'Under investigation'
                  ? 'Recovery plan proposed'
                  : inc.status,
            }
          : inc,
      ),
    }));

    return plan;
  },

  addRecoveryActionStep: (planId, values) => {
    set((state) => ({
      recoveryPlans: state.recoveryPlans.map((plan) => {
        if (plan.id !== planId) return plan;
        const lastAction = plan.actions[plan.actions.length - 1];
        const nextAction: RecoveryAction = {
          id: `ACT-${planId}-${plan.actions.length + 1}-${Date.now().toString().slice(-3)}`,
          stepOrder: plan.actions.length + 1,
          title: values.title.trim(),
          description: values.description.trim(),
          assignedOperator: values.assignedOperator.trim(),
          requiredToolId: values.requiredApprovalId
            ? 'request_human_approval'
            : 'record_recovery_result',
          requiredApprovalId: values.requiredApprovalId?.trim() || null,
          prerequisiteActionIds: lastAction ? [lastAction.id] : [],
          status: values.requiredApprovalId ? 'Awaiting approval' : 'Proposed',
          executionRecordId: null,
          outcomeNote: values.requiredApprovalId
            ? `Depends on ${values.requiredApprovalId}.`
            : 'Ready once prerequisites finish.',
        };
        return {
          ...plan,
          updatedAt: 'Just now (Simulated)',
          actions: [...plan.actions, nextAction],
        };
      }),
    }));
  },

  removeRecoveryActionStep: (planId, actionId) => {
    set((state) => ({
      recoveryPlans: state.recoveryPlans.map((plan) => {
        if (plan.id !== planId) return plan;
        const filtered = plan.actions
          .filter((a) => a.id !== actionId)
          .map((a, idx) => ({
            ...a,
            stepOrder: idx + 1,
            prerequisiteActionIds: a.prerequisiteActionIds.filter((pId) => pId !== actionId),
          }));
        return { ...plan, actions: filtered, updatedAt: 'Just now (Simulated)' };
      }),
    }));
  },

  reorderRecoveryActionStep: (planId, actionId, direction) => {
    set((state) => ({
      recoveryPlans: state.recoveryPlans.map((plan) => {
        if (plan.id !== planId) return plan;
        const idx = plan.actions.findIndex((a) => a.id === actionId);
        if (idx < 0) return plan;
        const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
        if (swapIdx < 0 || swapIdx >= plan.actions.length) return plan;
        const copy = [...plan.actions];
        const temp = copy[idx];
        copy[idx] = copy[swapIdx];
        copy[swapIdx] = temp;
        return {
          ...plan,
          actions: copy.map((a, index) => ({ ...a, stepOrder: index + 1 })),
          updatedAt: 'Just now (Simulated)',
        };
      }),
    }));
  },

  executeRecoveryActionStep: (planId, actionId, approvals, actorName) => {
    const plan = get().recoveryPlans.find((p) => p.id === planId);
    const action = plan?.actions.find((a) => a.id === actionId);
    if (!plan || !action) return { ok: false, reason: 'Recovery plan step not found.' };

    const guard = canExecuteRecoveryAction(action, plan.actions, approvals);
    if (!guard.canExecute) {
      return { ok: false, reason: guard.blockingReason };
    }

    const execId = `TEX-REC-${Date.now().toString().slice(-4)}`;
    set((state) => ({
      recoveryPlans: state.recoveryPlans.map((p) =>
        p.id === planId
          ? {
              ...p,
              updatedAt: 'Just now (Simulated)',
              actions: p.actions.map((a) =>
                a.id === actionId
                  ? {
                      ...a,
                      status: 'Completed',
                      executionRecordId: execId,
                      outcomeNote: `Completed simulated execution by ${actorName}.`,
                    }
                  : a,
              ),
            }
          : p,
      ),
    }));

    get().appendTimelineEvent({
      incidentId: plan.incidentId,
      timestamp: 'Just now (Simulated)',
      eventType: 'Simulated recovery action completed',
      actor: actorName,
      source: 'Operator Action',
      description: `Executed step "${action.title}" after verifying dependencies.`,
      previousStatus: null,
      updatedStatus: 'Recovery in progress',
      actionOutcome: 'Completed',
      relatedToolExecutionId: execId,
      relatedApprovalId: action.requiredApprovalId,
    });

    return { ok: true };
  },

  createEscalation: (workspaceId, params) => {
    const esc: Escalation = {
      id: `ESC-${Math.floor(410 + Math.random() * 580)}`,
      workspaceId,
      incidentId: params.incidentId,
      incidentTitle: params.incidentTitle,
      reason: params.reason,
      ownerName: params.ownerName,
      ownerRole: params.ownerRole,
      escalatedToRole: params.escalatedToRole,
      reviewDeadlineTimestamp: params.reviewDeadlineTimestamp,
      status: 'Active',
      notes: [params.note],
      createdAt: 'Just now (Simulated)',
    };
    set((state) => ({
      escalations: [esc, ...state.escalations],
      incidents: state.incidents.map((inc) =>
        inc.id === params.incidentId
          ? {
              ...inc,
              status: 'Escalated',
              lastUpdatedTimestamp: 'Just now (Simulated)',
              timeline: [
                ...inc.timeline,
                {
                  id: `evt-esc-${Date.now()}`,
                  incidentId: inc.id,
                  timestamp: 'Just now (Simulated)',
                  eventType: 'Incident escalated',
                  actor: params.ownerName,
                  source: 'Operator Action',
                  description: `Escalated to ${params.escalatedToRole}: ${params.reason}.`,
                  previousStatus: inc.status,
                  updatedStatus: 'Escalated',
                  actionOutcome: 'Proposed',
                  relatedToolExecutionId: null,
                  relatedApprovalId: null,
                },
              ],
            }
          : inc,
      ),
    }));
    return esc;
  },

  acknowledgeEscalation: (escalationId, ownerName) =>
    set((state) => ({
      escalations: state.escalations.map((e) =>
        e.id === escalationId
          ? {
              ...e,
              status: 'Acknowledged',
              ownerName,
              notes: [...e.notes, `Acknowledged by ${ownerName} (Simulated).`],
            }
          : e,
      ),
    })),

  resolveEscalation: (escalationId, operatorName, note) =>
    set((state) => ({
      escalations: state.escalations.map((e) =>
        e.id === escalationId
          ? {
              ...e,
              status: 'Resolved',
              notes: [...e.notes, `Resolved by ${operatorName}: ${note}`],
            }
          : e,
      ),
    })),

  reassignEscalation: (escalationId, ownerName, escalatedToRole, deadline, note) =>
    set((state) => ({
      escalations: state.escalations.map((e) =>
        e.id === escalationId
          ? {
              ...e,
              ownerName,
              escalatedToRole,
              reviewDeadlineTimestamp: deadline,
              status: 'Re-escalated',
              notes: [...e.notes, note],
            }
          : e,
      ),
    })),

  duplicatePlaybook: (playbookId, workspaceId) => {
    const src = get().playbooks.find((pb) => pb.id === playbookId);
    if (!src) return null;
    const copy: IncidentPlaybook = {
      ...src,
      id: `${src.id}-CUSTOM-${Date.now().toString().slice(-3)}`,
      workspaceId,
      name: `${src.name} (Workspace Copy)`,
      isTemplate: false,
      mandatorySafetyLocks: [...src.mandatorySafetyLocks],
      approvalRequirements: [...src.approvalRequirements],
      updatedAt: 'Just now',
    };
    set((state) => ({ playbooks: [copy, ...state.playbooks] }));
    return copy;
  },

  updatePlaybook: (playbookId, patch) =>
    set((state) => ({
      playbooks: state.playbooks.map((pb) =>
        pb.id === playbookId
          ? {
              ...pb,
              name: patch.name.trim(),
              description: patch.description.trim(),
              recommendedActions: patch.recommendedActions,
              escalationConditions: patch.escalationConditions,
              // Mandatory safety locks and approval rules remain immutable
              mandatorySafetyLocks: pb.mandatorySafetyLocks,
              approvalRequirements: pb.approvalRequirements,
              updatedAt: 'Just now',
            }
          : pb,
      ),
    })),

  updateSLAPolicy: (policyId, ackMin, resMin) =>
    set((state) => ({
      slaPolicies: state.slaPolicies.map((p) =>
        p.id === policyId
          ? {
              ...p,
              acknowledgementTargetMinutes: Math.max(5, ackMin),
              resolutionTargetMinutes: Math.max(15, resMin),
            }
          : p,
      ),
      lastUpdatedLabel: 'Updated demo SLA targets',
    })),

  startSimulation: () =>
    set((state) => ({
      simulation: { ...state.simulation, status: 'running' },
    })),

  pauseSimulation: () =>
    set((state) => ({
      simulation: { ...state.simulation, status: 'paused' },
    })),

  resumeSimulation: () =>
    set((state) => ({
      simulation: { ...state.simulation, status: 'running' },
    })),

  setScenario: (scenarioId) =>
    set((state) => ({
      simulation: {
        ...state.simulation,
        activeScenario: scenarioId,
        stepIndex: 0,
        lastEventSummary: `Selected scenario: ${scenarioId}. Click Advance or Start Simulation.`,
      },
    })),

  advanceSimulationStep: (workspaceId) => {
    const { simulation, incidents } = get();
    const out = computeIncidentScenarioStep(simulation.activeScenario, simulation.stepIndex);
    const nextTick = simulation.tick + 1;

    if (simulation.activeScenario === 'breakdown_approved' && simulation.stepIndex === 1) {
      const exists1024 = incidents.some((i) => i.id === 'INC-1024');
      if (!exists1024) {
        get().createIncident(
          workspaceId,
          {
            title: 'Tamil Voice Call Breakdown · Salem NH-44 (INC-1024)',
            category: 'Vehicle breakdown',
            severity: 'Critical',
            region: 'Tamil Nadu',
            description:
              'Safely parked driver verified via Tamil call; identified vehicle & SHP-4812, retrieved standby recovery options, and requested dispatcher sign-off.',
            reportedLocation: 'NH-44 near Salem Toll',
            reportedTimestamp: 'Just now (Simulated)',
            shipmentId: 'SHP-4812',
            tripId: 'TRP-301',
            vehicleId: 'veh-ka01',
            driverId: 'drv-karthik',
            warehouseId: 'WH-SLM-HUB',
            source: 'Simulated driver voice call',
            assignedOperator: 'Deepak K.',
            operationalImpact: 'Standby swap requested to contain SHP-4812 delay.',
            supportingNotes: 'Created by Voice AI breakdown simulation scenario.',
          },
          {
            customId: 'INC-1024',
            actorName: 'FleetVoice Breakdown Agent',
            vehicleReg: 'KA-01-FB-2041',
            driverName: 'Karthik M.',
          },
        );
      }
    }

    if (simulation.activeScenario === 'unverified_tracking_alert' && simulation.stepIndex === 0) {
      const existsTrack = incidents.some((i) => i.id === 'INC-1025');
      if (!existsTrack) {
        get().createIncident(
          workspaceId,
          {
            title: 'Informational Telemetry Drop Review (Unconfirmed Signal)',
            category: 'Tracking unavailable',
            severity: 'Informational',
            region: 'Telangana & Deccan',
            description:
              'Telemetry freshness exceeded threshold without emergency confirmation; calm verification check-in queued.',
            reportedLocation: 'Kurnool Hill Corridor',
            reportedTimestamp: 'Just now (Simulated)',
            vehicleId: 'veh-ap28',
            source: 'Simulated tracking alert',
            assignedOperator: 'Unassigned',
            operationalImpact:
              'Informational tracking verification only — not classified as an emergency.',
            supportingNotes:
              'Safeguard active: unverified telemetry gap cannot trigger emergency escalation.',
          },
          {
            customId: 'INC-1025',
            actorName: 'Mock Tracking Monitor',
            vehicleReg: 'AP-28-TR-3310',
          },
        );
      }
    }

    if (
      simulation.activeScenario === 'driver_verification_failure' ||
      simulation.activeScenario === 'tool_execution_failure'
    ) {
      const targetId = incidents.find((i) => i.workspaceId === workspaceId)?.id ?? 'INC-904';
      get().appendTimelineEvent({
        incidentId: targetId,
        timestamp: 'Just now (Simulated)',
        eventType:
          simulation.activeScenario === 'driver_verification_failure'
            ? 'Driver verification failed — escalated'
            : 'Business tool execution failure',
        actor: 'Voice Agent Tool Runner',
        source: 'AI Intelligence Engine',
        description: out.detail,
        previousStatus: null,
        updatedStatus: 'Escalated',
        actionOutcome: 'Failed',
        relatedToolExecutionId: `tex-fail-${nextTick}`,
        relatedApprovalId: null,
      });
    }

    set((state) => ({
      simulation: {
        ...state.simulation,
        tick: nextTick,
        stepIndex: state.simulation.stepIndex + 1,
        lastEventSummary: `${out.outcome}: ${out.detail}`,
      },
      lastUpdatedLabel: `Simulation Tick #${nextTick}`,
    }));
  },

  resetSimulation: () =>
    set({
      incidents: cloneIncidents(),
      recoveryPlans: cloneRecoveryPlans(),
      escalations: cloneEscalations(),
      simulation: { ...DEFAULT_SIMULATION },
      lastUpdatedLabel: 'Simulation reset',
    }),

  refreshIncidents: () => set({ lastUpdatedLabel: 'Refreshed simulated snapshot' }),

  resetIncidentsStore: () =>
    set({
      incidents: cloneIncidents(),
      recoveryPlans: cloneRecoveryPlans(),
      escalations: cloneEscalations(),
      playbooks: clonePlaybooks(),
      slaPolicies: clonePolicies(),
      selectedIncidentId: 'INC-904',
      simulation: { ...DEFAULT_SIMULATION },
      lastUpdatedLabel: 'Seeded snapshot',
    }),
}));
