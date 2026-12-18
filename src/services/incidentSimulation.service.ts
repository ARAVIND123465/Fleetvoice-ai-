import type { IncidentSimulationScenarioId } from '@/types/incident.types';

export interface IncidentScenarioStepOutput {
  headline: string;
  detail: string;
  outcome: 'Completed' | 'Proposed' | 'Failed' | 'Awaiting approval' | 'Escalated';
  completed: boolean;
}

export const INCIDENT_SIMULATION_SCENARIOS: ReadonlyArray<{
  id: IncidentSimulationScenarioId;
  label: string;
  description: string;
  steps: ReadonlyArray<string>;
}> = [
  {
    id: 'breakdown_approved',
    label: 'Vehicle breakdown with approved recovery (Salem Tamil Call -> INC-1024)',
    description:
      'Safely parked driver reports NH-44 coolant halt in Tamil; verifies DRV-104 & SHP-4812, creates INC-1024, requests & approves replacement dispatch.',
    steps: [
      'Safety check & driver identity verified (DRV-104, Karthik M. via Tamil voice call)',
      'Created incident INC-1024 and identified standby TN-30-BK-1029 at Salem Hub',
      'Dispatcher approved replacement truck dispatch & recorded simulated recovery step',
    ],
  },
  {
    id: 'breakdown_rejected',
    label: 'Vehicle breakdown with rejected recovery',
    description:
      'Replacement request is rejected by dispatcher due to payload mismatch; recovery step stays blocked and does NOT succeed.',
    steps: [
      'Drafted high-cost recovery proposal for roadside tow & cross-dock',
      'Operations Manager rejected proposal (Cost/payload mismatch)',
      'Execution blocked: zero dispatch triggered; incident awaiting alternate option',
    ],
  },
  {
    id: 'warehouse_waiting_delay',
    label: 'Shipment delay caused by warehouse waiting',
    description:
      'Extended geofence gate dwell exceeds 30 minutes and shifts downstream corridor SLA ETA.',
    steps: [
      'Geofence dwell detected > 30m at warehouse staging gate',
      'Shipment SLA risk escalated and dock reassignment proposed',
    ],
  },
  {
    id: 'cargo_damage_review',
    label: 'Cargo damage requiring human review',
    description:
      'Dock receiver notes outer carton crush; liability remains Pending Investigation until human supervisor review.',
    steps: [
      'Receiver reported pallet edge crush during unloading scan',
      'Root cause set to Pending Investigation — no driver blame assigned automatically',
    ],
  },
  {
    id: 'failed_delivery_reschedule',
    label: 'Failed delivery requiring rescheduling',
    description:
      'Closed gate at destination triggers depot staging and morning delivery slot request.',
    steps: [
      'Arrival verified at closed receiver premises',
      'Rescheduling addendum drafted for dispatcher confirmation',
    ],
  },
  {
    id: 'driver_verification_failure',
    label: 'Driver verification failure',
    description:
      'Caller failed license suffix verification; sensitive actions blocked & escalated.',
    steps: [
      'Inbound caller mismatch on verify_driver last-4 license check',
      'Tool blocked sensitive cargo details and escalated incident to shift dispatcher',
    ],
  },
  {
    id: 'unverified_tracking_alert',
    label: 'Tracking alert without confirmed incident',
    description:
      'Hill-shadow telemetry drop stays Informational — never escalated as an emergency automatically.',
    steps: [
      'Informational tracking signal gap logged without declaring emergency breakdown',
      'Verification voice check-in confirmed truck moving normally',
    ],
  },
  {
    id: 'tool_execution_failure',
    label: 'Business tool execution failure',
    description:
      'Mock depot API returns error; action marked Failed and routed to escalation queue.',
    steps: [
      'Attempted prepare_revised_eta returned simulated timeout failure',
      'Incident transitioned to Escalated with operator intervention notice',
    ],
  },
  {
    id: 'approval_timeout',
    label: 'Approval timeout escalation',
    description:
      'Unattended approval passes deadline, marks request Expired, and creates SLA escalation.',
    steps: [
      'Approval APR-301 crossed demonstration deadline timer',
      'Approval marked Expired; critical SLA escalation created for Fleet Manager',
    ],
  },
  {
    id: 'incident_reopened_incomplete',
    label: 'Incident reopened after incomplete resolution',
    description: 'Closed incident reopens with written explanation after follow-up check fails.',
    steps: [
      'Operator identified unverified POD exception after premature closure',
      'Incident transitioned Closed -> Reopened with audit explanation',
    ],
  },
];

export function computeIncidentScenarioStep(
  scenarioId: IncidentSimulationScenarioId,
  stepIndex: number,
): IncidentScenarioStepOutput {
  const scenario =
    INCIDENT_SIMULATION_SCENARIOS.find((s) => s.id === scenarioId) ??
    INCIDENT_SIMULATION_SCENARIOS[0];
  const clamped = Math.min(Math.max(stepIndex, 0), scenario.steps.length - 1);
  const completed = stepIndex >= scenario.steps.length - 1;
  const isFailureScenario =
    scenarioId === 'breakdown_rejected' ||
    scenarioId === 'driver_verification_failure' ||
    scenarioId === 'tool_execution_failure' ||
    scenarioId === 'approval_timeout';

  return {
    headline: scenario.label,
    detail: scenario.steps[clamped] ?? scenario.description,
    outcome: isFailureScenario && completed ? 'Failed' : completed ? 'Completed' : 'Proposed',
    completed,
  };
}
