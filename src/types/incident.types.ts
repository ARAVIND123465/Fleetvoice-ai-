import type { OperationalRegion } from './fleet.types';

// Preserved Control Tower (Task 08) subset types
export type IncidentCategory =
  | 'Vehicle breakdown'
  | 'Shipment delay'
  | 'Warehouse waiting'
  | 'Driver unavailable'
  | 'Damaged shipment'
  | 'Failed delivery';

export type IncidentSeverity = 'Critical' | 'High' | 'Medium' | 'Low';

export type IncidentStatus = 'Open' | 'Acknowledged' | 'In Recovery' | 'Resolved';

export interface ControlTowerIncident {
  id: string;
  workspaceId: string;
  category: IncidentCategory;
  vehicleRef: string;
  shipmentRef: string;
  region: Exclude<OperationalRegion, 'All Regions'>;
  assignedOperator: string;
  reportedTime: string;
  reportedMinutesAgo: number;
  resolutionMinutes: number | null;
  severity: IncidentSeverity;
  status: IncidentStatus;
  recommendedNextAction: string;
  summary: string;
}

// Task 14 — Comprehensive Enterprise Incident Management Models
export type ExtendedIncidentCategory =
  | 'Vehicle breakdown'
  | 'Shipment delay'
  | 'Warehouse waiting'
  | 'Loading delay'
  | 'Unloading delay'
  | 'Driver unavailable'
  | 'Cargo damage'
  | 'Missing cargo'
  | 'Delivery failure'
  | 'Route deviation'
  | 'Tracking unavailable'
  | 'Customer unavailable'
  | 'Document expiry'
  | 'Vehicle maintenance issue'
  | 'Reported safety concern'
  | 'Other operational exception';

export type ExtendedIncidentSeverity = 'Critical' | 'High' | 'Medium' | 'Low' | 'Informational';

export type IncidentLifecycleStatus =
  | 'Detected'
  | 'Reported'
  | 'Acknowledged'
  | 'Under investigation'
  | 'Recovery plan proposed'
  | 'Awaiting approval'
  | 'Recovery in progress'
  | 'Escalated'
  | 'Resolved'
  | 'Closed'
  | 'Reopened'
  | 'Cancelled';

export type IncidentSource =
  | 'Manual operator report'
  | 'Simulated driver voice call'
  | 'Simulated customer voice call'
  | 'Simulated tracking alert'
  | 'Simulated geofence event'
  | 'Simulated workflow'
  | 'Simulated system detection';

export type IncidentCategoryIconKey =
  | 'wrench'
  | 'clock'
  | 'warehouse'
  | 'package-x'
  | 'truck'
  | 'user-x'
  | 'route-off'
  | 'wifi-off'
  | 'file-warning'
  | 'shield-alert'
  | 'alert-circle';

export interface IncidentCategoryMeta {
  category: ExtendedIncidentCategory;
  description: string;
  icon: IncidentCategoryIconKey;
  recommendedPlaybookId: string;
  unverifiedSafetyNote: string;
}

export type TimelineActionOutcome = 'Proposed' | 'Approved' | 'Completed' | 'Failed';

export interface IncidentEvent {
  id: string;
  incidentId: string;
  timestamp: string;
  eventType: string;
  actor: string;
  source: IncidentSource | 'AI Intelligence Engine' | 'Approval Center' | 'Operator Action';
  description: string;
  previousStatus: IncidentLifecycleStatus | null;
  updatedStatus: IncidentLifecycleStatus | null;
  actionOutcome: TimelineActionOutcome;
  relatedToolExecutionId: string | null;
  relatedApprovalId: string | null;
}

export interface IncidentAssignment {
  operatorName: string;
  assignedAt: string;
  assignedBy: string;
  role: string;
}

export interface IncidentEvidence {
  id: string;
  kind:
    'Voice transcript excerpt' | 'Telemetry snapshot' | 'Operator inspection note' | 'POD check';
  label: string;
  recordedAt: string;
  recordedBy: string;
  verifiedRecord: boolean;
  summary: string;
}

export interface IncidentIntelligenceSummary {
  incidentSummary: string;
  reportedFacts: string[];
  verifiedRecords: string[];
  assumptions: string[];
  missingInformation: string[];
  potentialContributingFactors: string[];
  affectedShipmentSummary: string;
  affectedVehicleSummary: string;
  deliveryImpact: string;
  customerImpact: string;
  suggestedNextSteps: string[];
  simulatedRecommendations: string[];
  recommendedEscalation: string | null;
  requiredApprovals: string[];
}

export type RootCauseReviewStatus = 'Pending Investigation' | 'Cause Unknown' | 'Human Reviewed';

export interface RootCauseReview {
  incidentSummary: string;
  confirmedCause: string;
  possibleContributingFactors: string[];
  supportingEvidence: string;
  operationalImpact: string;
  correctiveActions: string;
  preventiveActions: string;
  assignedReviewer: string;
  reviewStatus: RootCauseReviewStatus;
  reviewedAt: string | null;
  humanReviewedConclusion: boolean;
}

export interface ResolutionChecklistItem {
  id: string;
  label: string;
  checked: boolean;
  required: boolean;
}

export interface ResolutionSummary {
  finalDescription: string;
  completedRecoveryActions: string[];
  outstandingActions: string[];
  resolvedAtTimestamp: string | null;
  resolvedElapsedMinutes: number | null;
  relatedShipmentOutcome: string;
  relatedVehicleOutcome: string;
  finalOperationalImpact: string;
  approvalHistoryNotes: string[];
  verificationChecklist: ResolutionChecklistItem[];
  followUpRequirements: string;
  reopenedReason?: string;
}

export interface SLAPolicy {
  id: string;
  workspaceId: string;
  category: ExtendedIncidentCategory | 'Default';
  severity: ExtendedIncidentSeverity;
  acknowledgementTargetMinutes: number;
  resolutionTargetMinutes: number;
  isDemonstrationConfig: true;
}

export type SLAHealthState =
  | 'Within target'
  | 'Approaching deadline'
  | 'Overdue'
  | 'Resolved within target'
  | 'Resolved outside target';

export interface SLAStatus {
  elapsedMinutes: number;
  acknowledgementDeadlineLabel: string;
  resolutionDeadlineLabel: string;
  remainingMinutes: number;
  overdueMinutes: number;
  status: SLAHealthState;
  acknowledgementMet: boolean;
}

export type EscalationReason =
  | 'Critical incident'
  | 'Driver verification failure'
  | 'Missing operational information'
  | 'Business tool failure'
  | 'Approval timeout'
  | 'SLA deadline approaching'
  | 'Recovery action failure'
  | 'Unresolved shipment exception'
  | 'Reported safety concern';

export type EscalationState = 'Active' | 'Acknowledged' | 'Resolved' | 'Re-escalated';

export interface Escalation {
  id: string;
  workspaceId: string;
  incidentId: string;
  incidentTitle: string;
  reason: EscalationReason;
  ownerName: string;
  ownerRole: string;
  escalatedToRole: string;
  reviewDeadlineTimestamp: string;
  status: EscalationState;
  notes: string[];
  createdAt: string;
}

export interface IncidentInternalNote {
  id: string;
  author: string;
  timestamp: string;
  body: string;
}

export interface Incident {
  id: string;
  workspaceId: string;
  title: string;
  category: ExtendedIncidentCategory;
  severity: ExtendedIncidentSeverity;
  status: IncidentLifecycleStatus;
  region: Exclude<OperationalRegion, 'All Regions'>;
  description: string;
  reportedLocation: string;
  reportedTimestamp: string;
  reportedMinutesAgo: number;
  createdTimestampMs: number;
  lastUpdatedTimestamp: string;
  source: IncidentSource;
  verifiedByOperator: boolean;
  assignedOperator: string;
  assignmentHistory: IncidentAssignment[];
  vehicleId: string | null;
  vehicleReg: string | null;
  driverId: string | null;
  driverName: string | null;
  shipmentId: string | null;
  tripId: string | null;
  warehouseId: string | null;
  conversationId: string | null;
  recoveryPlanId: string | null;
  relatedApprovalIds: string[];
  operationalImpact: string;
  supportingNotes: string;
  internalNotes: IncidentInternalNote[];
  evidence: IncidentEvidence[];
  timeline: IncidentEvent[];
  intelligence: IncidentIntelligenceSummary;
  rootCauseReview: RootCauseReview;
  resolutionSummary: ResolutionSummary;
  isDraft?: boolean;
  cancellationReason?: string;
}

export type IncidentSimulationScenarioId =
  | 'breakdown_approved'
  | 'breakdown_rejected'
  | 'warehouse_waiting_delay'
  | 'cargo_damage_review'
  | 'failed_delivery_reschedule'
  | 'driver_verification_failure'
  | 'unverified_tracking_alert'
  | 'tool_execution_failure'
  | 'approval_timeout'
  | 'incident_reopened_incomplete';

export interface IncidentSimulationState {
  status: 'idle' | 'running' | 'paused';
  activeScenario: IncidentSimulationScenarioId;
  tick: number;
  stepIndex: number;
  lastEventSummary: string;
}
