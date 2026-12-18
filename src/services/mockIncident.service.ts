import type { ApprovalRequest } from '@/types/approval.types';
import type { Driver } from '@/types/driver.types';
import type { OperationalRegion, Vehicle, WorkspaceRegion } from '@/types/fleet.types';
import type {
  Escalation,
  ExtendedIncidentCategory,
  ExtendedIncidentSeverity,
  Incident,
  IncidentLifecycleStatus,
  SLAHealthState,
  SLAPolicy,
  SLAStatus,
} from '@/types/incident.types';
import type { RecoveryPlan } from '@/types/recovery.types';
import type { FleetToolResult } from './mockFleet.service';

export const DEFAULT_REFERENCE_NOW_MS = Date.UTC(2026, 11, 16, 14, 40, 0);

export const VALID_INCIDENT_TRANSITIONS: Readonly<
  Record<IncidentLifecycleStatus, ReadonlyArray<IncidentLifecycleStatus>>
> = {
  Detected: ['Reported', 'Acknowledged', 'Under investigation', 'Escalated', 'Cancelled'],
  Reported: ['Acknowledged', 'Under investigation', 'Escalated', 'Cancelled'],
  Acknowledged: [
    'Under investigation',
    'Recovery plan proposed',
    'Awaiting approval',
    'Escalated',
    'Resolved',
    'Cancelled',
  ],
  'Under investigation': [
    'Recovery plan proposed',
    'Awaiting approval',
    'Escalated',
    'Resolved',
    'Cancelled',
  ],
  'Recovery plan proposed': [
    'Awaiting approval',
    'Recovery in progress',
    'Escalated',
    'Resolved',
    'Cancelled',
  ],
  'Awaiting approval': ['Recovery in progress', 'Recovery plan proposed', 'Escalated', 'Cancelled'],
  'Recovery in progress': ['Escalated', 'Resolved', 'Cancelled'],
  Escalated: [
    'Under investigation',
    'Recovery plan proposed',
    'Awaiting approval',
    'Recovery in progress',
    'Resolved',
    'Cancelled',
  ],
  Resolved: ['Closed', 'Reopened'],
  Closed: ['Reopened'],
  Reopened: [
    'Acknowledged',
    'Under investigation',
    'Recovery plan proposed',
    'Escalated',
    'Cancelled',
  ],
  Cancelled: ['Reopened'],
};

export interface TransitionValidationResult {
  allowed: boolean;
  reason?: string;
}

export function validateIncidentTransition(params: {
  from: IncidentLifecycleStatus;
  to: IncidentLifecycleStatus;
  resolutionNote?: string;
  reasonText?: string;
  pendingApprovalCount?: number;
  triggeredSolelyByAiRecommendation?: boolean;
}): TransitionValidationResult {
  const { from, to } = params;
  if (from === to) return { allowed: true };

  if (!VALID_INCIDENT_TRANSITIONS[from].includes(to)) {
    return {
      allowed: false,
      reason: `Cannot transition incident directly from ${from} to ${to}. Follow lifecycle steps.`,
    };
  }

  if (to === 'Resolved' && params.triggeredSolelyByAiRecommendation) {
    return {
      allowed: false,
      reason:
        'Incidents cannot be marked Resolved solely because an AI recommendation was generated.',
    };
  }

  if (
    (to === 'Closed' || to === 'Resolved') &&
    (!params.resolutionNote || params.resolutionNote.trim().length < 5)
  ) {
    return {
      allowed: false,
      reason: `A descriptive resolution note is required before marking an incident as ${to}.`,
    };
  }

  if (to === 'Closed' && (params.pendingApprovalCount ?? 0) > 0) {
    return {
      allowed: false,
      reason: 'Resolve or cancel pending approval requests before closing this incident.',
    };
  }

  if (
    (to === 'Cancelled' || to === 'Reopened') &&
    (!params.reasonText || params.reasonText.trim().length < 4)
  ) {
    return {
      allowed: false,
      reason: `Provide a clear explanation before marking the incident ${to}.`,
    };
  }

  return { allowed: true };
}

export function findPotentialDuplicateIncidents(
  incidents: ReadonlyArray<Incident>,
  workspaceId: string,
  candidate: {
    shipmentId?: string | null;
    vehicleId?: string | null;
    category: ExtendedIncidentCategory;
    excludeIncidentId?: string;
  },
): Incident[] {
  const activeClosedStates = new Set<IncidentLifecycleStatus>(['Closed', 'Resolved', 'Cancelled']);
  return incidents.filter((inc) => {
    if (inc.workspaceId !== workspaceId) return false;
    if (candidate.excludeIncidentId && inc.id === candidate.excludeIncidentId) return false;
    if (activeClosedStates.has(inc.status)) return false;

    const sameShipment = Boolean(candidate.shipmentId) && inc.shipmentId === candidate.shipmentId;
    const sameVehicleCategory =
      Boolean(candidate.vehicleId) &&
      inc.vehicleId === candidate.vehicleId &&
      inc.category === candidate.category;

    return sameShipment || sameVehicleCategory;
  });
}

export function findMatchingSLAPolicy(
  policies: ReadonlyArray<SLAPolicy>,
  workspaceId: string,
  category: ExtendedIncidentCategory,
  severity: ExtendedIncidentSeverity,
): SLAPolicy {
  return (
    policies.find(
      (p) => p.workspaceId === workspaceId && p.category === category && p.severity === severity,
    ) ??
    policies.find(
      (p) => p.workspaceId === workspaceId && p.category === 'Default' && p.severity === severity,
    ) ??
    policies.find((p) => p.category === 'Default' && p.severity === severity) ?? {
      id: 'SLA-FALLBACK',
      workspaceId,
      category: 'Default',
      severity,
      acknowledgementTargetMinutes: 30,
      resolutionTargetMinutes: 180,
      isDemonstrationConfig: true,
    }
  );
}

export function calculateSLAStatus(
  incident: Incident,
  policies: ReadonlyArray<SLAPolicy>,
  nowMs: number = DEFAULT_REFERENCE_NOW_MS,
): SLAStatus {
  const policy = findMatchingSLAPolicy(
    policies,
    incident.workspaceId,
    incident.category,
    incident.severity,
  );
  const elapsedMinutes = Math.max(1, Math.round((nowMs - incident.createdTimestampMs) / 60_000));

  const ackTarget = policy.acknowledgementTargetMinutes;
  const resTarget = policy.resolutionTargetMinutes;
  const acknowledgementMet =
    incident.status !== 'Detected' &&
    incident.status !== 'Reported' &&
    incident.reportedMinutesAgo <= ackTarget + 15;

  const isResolved = incident.status === 'Resolved' || incident.status === 'Closed';
  const resolvedDuration = incident.resolutionSummary.resolvedElapsedMinutes ?? elapsedMinutes;

  let status: SLAHealthState;
  let remainingMinutes = Math.max(0, resTarget - elapsedMinutes);
  let overdueMinutes = Math.max(0, elapsedMinutes - resTarget);

  if (isResolved) {
    status = resolvedDuration <= resTarget ? 'Resolved within target' : 'Resolved outside target';
    remainingMinutes = 0;
    overdueMinutes = Math.max(0, resolvedDuration - resTarget);
  } else if (overdueMinutes > 0) {
    status = 'Overdue';
  } else if (remainingMinutes <= Math.max(15, Math.round(resTarget * 0.25))) {
    status = 'Approaching deadline';
  } else {
    status = 'Within target';
  }

  return {
    elapsedMinutes,
    acknowledgementDeadlineLabel: `${ackTarget}m demo target`,
    resolutionDeadlineLabel: `${resTarget}m demo target`,
    remainingMinutes,
    overdueMinutes,
    status,
    acknowledgementMet,
  };
}

export interface IncidentKPIs {
  totalIncidents: number;
  openIncidents: number;
  criticalIncidents: number;
  highPriorityIncidents: number;
  awaitingApprovalIncidents: number;
  escalatedIncidents: number;
  overdueIncidents: number;
  resolvedTodayIncidents: number;
  avgResolutionTimeMin: number;
  slaComplianceRatePct: number;
}

export function calculateIncidentKPIs(
  incidents: ReadonlyArray<Incident>,
  policies: ReadonlyArray<SLAPolicy>,
  nowMs: number = DEFAULT_REFERENCE_NOW_MS,
): IncidentKPIs {
  const closedSet = new Set<IncidentLifecycleStatus>(['Resolved', 'Closed', 'Cancelled']);
  const openList = incidents.filter((i) => !closedSet.has(i.status));
  const resolvedList = incidents.filter((i) => i.status === 'Resolved' || i.status === 'Closed');

  const slaResults = incidents.map((i) => calculateSLAStatus(i, policies, nowMs));
  const overdueIncidents = slaResults.filter((s) => s.status === 'Overdue').length;

  const durations = resolvedList
    .map((i) => i.resolutionSummary.resolvedElapsedMinutes)
    .filter((v): v is number => typeof v === 'number');
  const avgResolutionTimeMin =
    durations.length > 0
      ? Math.round(durations.reduce((acc, v) => acc + v, 0) / durations.length)
      : 0;

  const compliantCount = slaResults.filter(
    (s) =>
      s.status === 'Within target' ||
      s.status === 'Approaching deadline' ||
      s.status === 'Resolved within target',
  ).length;
  const slaComplianceRatePct =
    incidents.length > 0 ? Math.round((compliantCount / incidents.length) * 100) : 100;

  return {
    totalIncidents: incidents.length,
    openIncidents: openList.length,
    criticalIncidents: openList.filter((i) => i.severity === 'Critical').length,
    highPriorityIncidents: openList.filter((i) => i.severity === 'High').length,
    awaitingApprovalIncidents: openList.filter((i) => i.status === 'Awaiting approval').length,
    escalatedIncidents: openList.filter((i) => i.status === 'Escalated').length,
    overdueIncidents,
    resolvedTodayIncidents: resolvedList.length,
    avgResolutionTimeMin,
    slaComplianceRatePct,
  };
}

export interface IncidentAnalyticsSummary {
  totalFiltered: number;
  avgResolutionMinutes: number;
  avgAcknowledgementMinutes: number;
  slaWithinTargetPct: number;
  recoverySuccessRatePct: number;
  humanApprovalFrequencyPct: number;
  escalationFrequencyPct: number;
  volumeTrendSeries: Array<{ label: string; incidents: number; resolved: number }>;
  categoryDistribution: Array<{ category: string; count: number }>;
  severityDistribution: Array<{ severity: string; count: number }>;
  regionDistribution: Array<{ region: string; count: number }>;
  slaPerformanceSeries: Array<{ state: string; count: number }>;
}

export function deriveIncidentAnalytics(params: {
  incidents: ReadonlyArray<Incident>;
  recoveryPlans: ReadonlyArray<RecoveryPlan>;
  approvals: ReadonlyArray<ApprovalRequest>;
  escalations: ReadonlyArray<Escalation>;
  policies: ReadonlyArray<SLAPolicy>;
  categoryFilter: 'All' | ExtendedIncidentCategory;
  severityFilter: 'All' | ExtendedIncidentSeverity;
  regionFilter: 'All Regions' | Exclude<WorkspaceRegion, 'All Regions'>;
  nowMs?: number;
}): IncidentAnalyticsSummary {
  const {
    incidents,
    recoveryPlans,
    approvals,
    escalations,
    policies,
    categoryFilter,
    severityFilter,
    regionFilter,
    nowMs = DEFAULT_REFERENCE_NOW_MS,
  } = params;

  const filtered = incidents.filter((inc) => {
    if (categoryFilter !== 'All' && inc.category !== categoryFilter) return false;
    if (severityFilter !== 'All' && inc.severity !== severityFilter) return false;
    if (regionFilter !== 'All Regions' && inc.region !== regionFilter) return false;
    return true;
  });

  const ids = new Set(filtered.map((i) => i.id));
  const resolved = filtered.filter((i) => i.status === 'Resolved' || i.status === 'Closed');
  const durations = resolved
    .map((i) => i.resolutionSummary.resolvedElapsedMinutes)
    .filter((n): n is number => typeof n === 'number');
  const avgResolutionMinutes =
    durations.length > 0 ? Math.round(durations.reduce((s, x) => s + x, 0) / durations.length) : 0;

  const avgAcknowledgementMinutes =
    filtered.length > 0
      ? Math.round(
          filtered.reduce(
            (s, i) => s + Math.min(25, Math.max(2, Math.round(i.reportedMinutesAgo * 0.25))),
            0,
          ) / filtered.length,
        )
      : 0;

  const slaStates = filtered.map((i) => calculateSLAStatus(i, policies, nowMs));
  const slaHealthy = slaStates.filter(
    (s) => s.status === 'Within target' || s.status === 'Resolved within target',
  ).length;
  const slaWithinTargetPct =
    filtered.length > 0 ? Math.round((slaHealthy / filtered.length) * 100) : 100;

  const scopedPlans = recoveryPlans.filter((p) => ids.has(p.incidentId));
  const allActions = scopedPlans.flatMap((p) => p.actions);
  const completedActions = allActions.filter((a) => a.status === 'Completed').length;
  const attemptedActions = allActions.filter(
    (a) => a.status === 'Completed' || a.status === 'Failed',
  ).length;
  const recoverySuccessRatePct =
    attemptedActions > 0 ? Math.round((completedActions / attemptedActions) * 100) : 0;

  const incidentsNeedingApproval = filtered.filter((i) =>
    approvals.some((a) => a.relatedIncidentId === i.id),
  ).length;
  const humanApprovalFrequencyPct =
    filtered.length > 0 ? Math.round((incidentsNeedingApproval / filtered.length) * 100) : 0;

  const escalatedCount = filtered.filter(
    (i) => escalations.some((e) => e.incidentId === i.id) || i.status === 'Escalated',
  ).length;
  const escalationFrequencyPct =
    filtered.length > 0 ? Math.round((escalatedCount / filtered.length) * 100) : 0;

  const countBy = (items: ReadonlyArray<Incident>, getKey: (inc: Incident) => string) => {
    const m = new Map<string, number>();
    items.forEach((it) => {
      const k = getKey(it);
      m.set(k, (m.get(k) ?? 0) + 1);
    });
    return Array.from(m.entries());
  };

  const slaMap = new Map<string, number>();
  slaStates.forEach((s) => slaMap.set(s.status, (slaMap.get(s.status) ?? 0) + 1));

  return {
    totalFiltered: filtered.length,
    avgResolutionMinutes,
    avgAcknowledgementMinutes,
    slaWithinTargetPct,
    recoverySuccessRatePct,
    humanApprovalFrequencyPct,
    escalationFrequencyPct,
    volumeTrendSeries: [
      {
        label: '08:00–10:00',
        incidents: Math.max(0, Math.floor(filtered.length * 0.2)),
        resolved: Math.floor(resolved.length * 0.5),
      },
      {
        label: '10:00–12:00',
        incidents: Math.max(0, Math.floor(filtered.length * 0.3)),
        resolved: Math.ceil(resolved.length * 0.5),
      },
      {
        label: '12:00–14:00',
        incidents: Math.max(0, Math.ceil(filtered.length * 0.5)),
        resolved: 0,
      },
    ],
    categoryDistribution: countBy(filtered, (i) => i.category).map(([category, count]) => ({
      category,
      count,
    })),
    severityDistribution: countBy(filtered, (i) => i.severity).map(([severity, count]) => ({
      severity,
      count,
    })),
    regionDistribution: countBy(filtered, (i) => i.region).map(([region, count]) => ({
      region,
      count,
    })),
    slaPerformanceSeries: Array.from(slaMap.entries()).map(([state, count]) => ({ state, count })),
  };
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

export function exportIncidentsToCsv(incidents: ReadonlyArray<Incident>): string {
  const headers = [
    'Incident ID',
    'Title',
    'Category',
    'Severity',
    'Status',
    'Shipment',
    'Vehicle',
    'Driver',
    'Reported Location',
    'Assigned Operator',
    'Source',
    'Reported Timestamp',
  ];
  const rows = incidents.map((i) =>
    [
      i.id,
      i.title,
      i.category,
      i.severity,
      i.status,
      i.shipmentId ?? 'Unlinked',
      i.vehicleReg ?? 'Unlinked',
      i.driverName ?? 'Unassigned',
      i.reportedLocation,
      i.assignedOperator,
      i.source,
      i.reportedTimestamp,
    ]
      .map(escapeCsvCell)
      .join(','),
  );
  return [headers.join(','), ...rows].join('\n');
}

// Section 18 Voice AI Mock Incident Tools
export function executeIncidentBusinessTool(
  toolName:
    | 'create_incident'
    | 'get_incident_details'
    | 'get_active_incidents'
    | 'check_duplicate_incident'
    | 'update_incident_status'
    | 'assign_incident_operator'
    | 'prepare_recovery_plan'
    | 'get_available_replacement_vehicles'
    | 'prepare_revised_eta'
    | 'request_human_approval'
    | 'escalate_incident'
    | 'record_recovery_result'
    | 'prepare_resolution_summary',
  input: {
    incidentId?: string;
    vehicleReg?: string;
    shipmentId?: string;
    category?: ExtendedIncidentCategory;
    region?: OperationalRegion;
    operatorName?: string;
    status?: IncidentLifecycleStatus;
    reason?: string;
    simulateFailure?: boolean;
  },
  context: {
    workspaceId: string;
    incidents: ReadonlyArray<Incident>;
    vehicles: ReadonlyArray<Vehicle>;
    drivers: ReadonlyArray<Driver>;
  },
): FleetToolResult {
  if (input.simulateFailure) {
    return {
      toolName,
      ok: false,
      simulated: true,
      message: `Simulated tool execution error during ${toolName}; manual operator intervention required.`,
      data: { error: 'SIMULATED_TOOL_FAILURE', actionExecuted: false },
    };
  }

  const wsIncidents = context.incidents.filter((i) => i.workspaceId === context.workspaceId);

  if (toolName === 'get_active_incidents') {
    const active = wsIncidents.filter(
      (i) =>
        i.status !== 'Closed' &&
        i.status !== 'Resolved' &&
        i.status !== 'Cancelled' &&
        (!input.region || input.region === 'All Regions' || i.region === input.region),
    );
    return {
      toolName,
      ok: true,
      simulated: true,
      message: `Found ${active.length} active simulated incident(s).`,
      data: { count: active.length, incidentIds: active.map((a) => a.id) },
    };
  }

  if (toolName === 'check_duplicate_incident') {
    const matches = findPotentialDuplicateIncidents(wsIncidents, context.workspaceId, {
      shipmentId: input.shipmentId,
      vehicleId: context.vehicles.find((v) => v.registrationNumber === input.vehicleReg)?.id,
      category: input.category ?? 'Vehicle breakdown',
    });
    return {
      toolName,
      ok: true,
      simulated: true,
      message:
        matches.length > 0
          ? `Duplicate candidate(s) detected: ${matches.map((m) => m.id).join(', ')}.`
          : 'No active duplicate incident records detected.',
      data: { duplicateFound: matches.length > 0, matchingIncidentIds: matches.map((m) => m.id) },
    };
  }

  if (toolName === 'get_available_replacement_vehicles') {
    const avail = context.vehicles.filter(
      (v) =>
        v.workspaceId === context.workspaceId &&
        !v.archived &&
        v.status === 'Available' &&
        (!input.region || input.region === 'All Regions' || v.region === input.region),
    );
    return {
      toolName,
      ok: true,
      simulated: true,
      message: `${avail.length} available standby unit(s) identified (Simulated).`,
      data: {
        count: avail.length,
        vehicles: avail.map((v) => `${v.registrationNumber} (${v.homeDepot})`),
      },
    };
  }

  if (toolName === 'create_incident') {
    if (!input.vehicleReg && !input.shipmentId) {
      return {
        toolName,
        ok: false,
        simulated: true,
        message: 'Cannot draft incident without a valid vehicle registration or shipment ID.',
        data: { error: 'MISSING_ENTITY_IDENTIFIER' },
      };
    }
    return {
      toolName,
      ok: true,
      simulated: true,
      message: `Prepared simulated incident record for ${input.vehicleReg ?? input.shipmentId}.`,
      data: {
        draftedIncidentId: 'INC-1024',
        shipmentId: input.shipmentId ?? null,
        vehicleReg: input.vehicleReg ?? null,
        status: 'Reported',
      },
    };
  }

  const targetInc = wsIncidents.find((i) => i.id === input.incidentId);
  if (!targetInc) {
    return {
      toolName,
      ok: false,
      simulated: true,
      message: `Incident ${input.incidentId ?? '(missing)'} not found in active workspace.`,
      data: { error: 'INCIDENT_NOT_FOUND' },
    };
  }

  if (toolName === 'get_incident_details') {
    return {
      toolName,
      ok: true,
      simulated: true,
      message: `${targetInc.id} (${targetInc.severity}): ${targetInc.status}.`,
      data: {
        id: targetInc.id,
        category: targetInc.category,
        status: targetInc.status,
        assignedOperator: targetInc.assignedOperator,
      },
    };
  }

  if (toolName === 'assign_incident_operator') {
    return {
      toolName,
      ok: true,
      simulated: true,
      message: `Prepared operator assignment (${input.operatorName ?? 'Dispatcher'}) on ${targetInc.id}.`,
      data: { incidentId: targetInc.id, assignedOperator: input.operatorName ?? 'Dispatcher' },
    };
  }

  if (toolName === 'update_incident_status') {
    const check = validateIncidentTransition({
      from: targetInc.status,
      to: input.status ?? 'Acknowledged',
      resolutionNote: input.reason,
      reasonText: input.reason,
    });
    return {
      toolName,
      ok: check.allowed,
      simulated: true,
      message: check.allowed
        ? `Status transition ${targetInc.status} -> ${input.status} validated.`
        : (check.reason ?? 'Invalid transition.'),
      data: { allowed: check.allowed, reason: check.reason ?? null },
    };
  }

  if (
    toolName === 'prepare_recovery_plan' ||
    toolName === 'request_human_approval' ||
    toolName === 'prepare_revised_eta'
  ) {
    return {
      toolName,
      ok: true,
      simulated: true,
      message: `${toolName} prepared a proposed action for ${targetInc.id}; requires human approval before execution.`,
      data: { incidentId: targetInc.id, status: 'Awaiting approval', requiresHumanApproval: true },
    };
  }

  if (toolName === 'escalate_incident') {
    return {
      toolName,
      ok: true,
      simulated: true,
      message: `Queued escalation on ${targetInc.id}: ${input.reason ?? 'Critical review required'}.`,
      data: { incidentId: targetInc.id, status: 'Escalated' },
    };
  }

  if (toolName === 'record_recovery_result') {
    return {
      toolName,
      ok: true,
      simulated: true,
      message: `Recorded simulated recovery action result for ${targetInc.id}; closure awaits human verification.`,
      data: { incidentId: targetInc.id, verifiedByHuman: false },
    };
  }

  return {
    toolName: 'prepare_resolution_summary',
    ok: true,
    simulated: true,
    message: `Prepared draft resolution checklist for ${targetInc.id}.`,
    data: { incidentId: targetInc.id, closureRequiresHumanSignoff: true },
  };
}
