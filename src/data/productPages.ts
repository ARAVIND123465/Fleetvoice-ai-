import type { LanguageCode } from './liveCall';

export interface ProductModuleCard {
  id: string;
  title: string;
  description: string;
  to: string;
}

export interface ArchitectureLayer {
  id: string;
  step: string;
  title: string;
  summary: string;
  payloadExample: string;
}

export const PRODUCT_MODULES: ReadonlyArray<ProductModuleCard> = [
  {
    id: 'voice-agents',
    title: 'Voice AI Agents',
    description:
      'Inbound and outbound multilingual calls for driver verification, breakdown reporting and customer ETA updates.',
    to: '/product/voice-agents',
  },
  {
    id: 'fleet-intelligence',
    title: 'Fleet Intelligence',
    description:
      'Live shipment status, delay indicators, vehicle availability and operational risk views built from call logs.',
    to: '/product/fleet-intelligence',
  },
  {
    id: 'exception-management',
    title: 'Exception Management',
    description:
      'Structured incident timelines covering breakdowns, delays, warehouse waiting and failed deliveries.',
    to: '/product/exception-management',
  },
  {
    id: 'automation',
    title: 'Workflow Automation',
    description:
      'Event-triggered call flows, conditional rules, retry policies, system API updates and human approvals.',
    to: '/product/automation',
  },
  {
    id: 'conversations',
    title: 'Conversation Intelligence',
    description:
      'Searchable simulated call transcripts, language filters, summaries and executed action timelines.',
    to: '/product/conversations',
  },
];

export const PRODUCT_ARCHITECTURE_LAYERS: ReadonlyArray<ArchitectureLayer> = [
  {
    id: 'signal',
    step: '01',
    title: 'Logistics Event Signal',
    summary: 'Telematics, TMS or warehouse schedule triggers an exception or routine check-in.',
    payloadExample: 'event: "vehicle.stopped_unscheduled" · unit: "KA-01" · shipment: "SHP-4812"',
  },
  {
    id: 'voice',
    step: '02',
    title: 'Multilingual Voice Call',
    summary:
      'Agent phones the driver, warehouse dock or customer in English, Tamil, Hindi or Kannada.',
    payloadExample: 'direction: "outbound" · language: "ta" · speaker: "driver_primary"',
  },
  {
    id: 'verify',
    step: '03',
    title: 'Driver & Shipment Verification',
    summary: 'Confirms driver identity, shipment ID, stop location and root cause before acting.',
    payloadExample: 'verified: true · cause: "engine_overheat" · highway: "NH-44"',
  },
  {
    id: 'policy',
    step: '04',
    title: 'Authorized Workflow & Approval',
    summary:
      'Executes allowed ETA updates automatically and pauses recovery dispatch for human sign-off.',
    payloadExample: 'eta_update: "auto_sent" · recovery_truck: "awaiting_dispatcher_approval"',
  },
  {
    id: 'sync',
    step: '05',
    title: 'System Record & Notification',
    summary: 'Writes structured outcomes back to TMS, telematics and customer notifications.',
    payloadExample: 'ticket: "#SIM-402" · depot_notified: true · status: "verified_resolution"',
  },
];

export interface AgentRoleCard {
  id: string;
  direction: 'Outbound' | 'Inbound';
  title: string;
  summary: string;
  outcome: string;
}

export const VOICE_AGENT_ROLES: ReadonlyArray<AgentRoleCard> = [
  {
    id: 'driver-checkin',
    direction: 'Outbound',
    title: 'Driver check-ins',
    summary: 'Scheduled voice calls confirm route progress, fuel stops and mandatory rest breaks.',
    outcome: 'Logs verified check-in status to dispatch',
  },
  {
    id: 'breakdown-reporting',
    direction: 'Inbound',
    title: 'Breakdown reporting',
    summary:
      'Drivers report mechanical issues hands-free in their own language with shipment verification.',
    outcome: 'Creates incident ticket and notifies nearest depot',
  },
  {
    id: 'customer-eta',
    direction: 'Outbound',
    title: 'Customer delivery updates',
    summary: 'Calls receivers with revised arrival windows and confirms dock or gate availability.',
    outcome: 'Records customer confirmation before arrival',
  },
  {
    id: 'warehouse-coord',
    direction: 'Outbound',
    title: 'Warehouse coordination',
    summary:
      'Alerts receiving docks when trucks face traffic delays and negotiates updated unloading slots.',
    outcome: 'Updates warehouse dock schedule without hold queues',
  },
];

export interface FleetVehicleItem {
  id: string;
  shipmentId: string;
  driver: string;
  corridor: string;
  status: 'Breakdown' | 'Delayed' | 'On Schedule' | 'Dock Waiting';
  availability: 'Unavailable' | 'On Route' | 'At Dock';
  delayMinutes: number;
  risk: 'High' | 'Medium' | 'Low';
  lastCallSummary: string;
}

export const SIMULATED_FLEET_VEHICLES: ReadonlyArray<FleetVehicleItem> = [
  {
    id: 'KA-01',
    shipmentId: 'SHP-4812',
    driver: 'Verified · Tamil',
    corridor: 'Bengaluru → Salem (NH-44)',
    status: 'Breakdown',
    availability: 'Unavailable',
    delayMinutes: 90,
    risk: 'High',
    lastCallSummary: 'Engine overheating confirmed; Salem depot notified and recovery approved.',
  },
  {
    id: 'TN-09',
    shipmentId: 'SHP-4835',
    driver: 'Verified · Tamil',
    corridor: 'Chennai → Hosur',
    status: 'Delayed',
    availability: 'On Route',
    delayMinutes: 35,
    risk: 'Medium',
    lastCallSummary: 'Toll congestion reported; customer notified of revised 5:30 PM ETA.',
  },
  {
    id: 'MH-12',
    shipmentId: 'SHP-4841',
    driver: 'Verified · Hindi',
    corridor: 'Pune → Nashik',
    status: 'Dock Waiting',
    availability: 'At Dock',
    delayMinutes: 45,
    risk: 'Medium',
    lastCallSummary: 'Warehouse gate queue verified; bay 4 reassignment requested.',
  },
  {
    id: 'KA-05',
    shipmentId: 'SHP-4859',
    driver: 'Verified · Kannada',
    corridor: 'Mysuru → Bengaluru',
    status: 'On Schedule',
    availability: 'On Route',
    delayMinutes: 0,
    risk: 'Low',
    lastCallSummary: 'Scheduled check-in completed; fuel and rest compliance confirmed.',
  },
];

export type ExceptionScenarioId =
  | 'breakdown'
  | 'delay'
  | 'warehouse-waiting'
  | 'driver-unavailable'
  | 'damaged-shipment'
  | 'failed-delivery';

export interface ExceptionLifecycleEvent {
  stage: string;
  detail: string;
  owner: string;
}

export interface ExceptionScenarioData {
  id: ExceptionScenarioId;
  label: string;
  shipmentId: string;
  vehicleId: string;
  requiresApproval: boolean;
  summary: string;
  events: ReadonlyArray<ExceptionLifecycleEvent>;
}

export const EXCEPTION_SCENARIOS: ReadonlyArray<ExceptionScenarioData> = [
  {
    id: 'breakdown',
    label: 'Vehicle breakdown',
    shipmentId: 'SHP-4812',
    vehicleId: 'KA-01',
    requiresApproval: true,
    summary:
      'Driver reports engine overheating on NH-44; replacement truck dispatch requires approval.',
    events: [
      {
        stage: 'Detection',
        detail: 'Telematics flags unscheduled 14-minute highway stop.',
        owner: 'GPS Trigger',
      },
      {
        stage: 'Voice communication',
        detail: 'Agent verifies driver and shipment SHP-4812 in Tamil.',
        owner: 'Voice AI',
      },
      {
        stage: 'Incident creation',
        detail: 'Logs simulated breakdown ticket #SIM-402.',
        owner: 'Incident API',
      },
      {
        stage: 'Recovery planning',
        detail: 'Identifies standby truck at Salem depot (28 km away).',
        owner: 'Depot Sync',
      },
      {
        stage: 'Human approval',
        detail: 'Dispatcher reviews cost and approves replacement truck.',
        owner: 'Dispatcher',
      },
      {
        stage: 'Verified resolution',
        detail: 'Customer receives revised +90 min ETA confirmation.',
        owner: 'FleetVoice AI',
      },
    ],
  },
  {
    id: 'delay',
    label: 'Shipment delay',
    shipmentId: 'SHP-4835',
    vehicleId: 'TN-09',
    requiresApproval: false,
    summary:
      'Highway diversion adds 35 minutes; agent calls receiving dock and customer automatically.',
    events: [
      {
        stage: 'Detection',
        detail: 'Route ETA slips past promised 30-minute threshold.',
        owner: 'TMS Monitor',
      },
      {
        stage: 'Voice communication',
        detail: 'Driver confirms traffic bottleneck and new arrival estimate.',
        owner: 'Voice AI',
      },
      {
        stage: 'Incident creation',
        detail: 'Updates shipment delay reason code in dispatch queue.',
        owner: 'TMS Sync',
      },
      {
        stage: 'Recovery planning',
        detail: 'Calculates revised delivery slot at 5:30 PM.',
        owner: 'Schedule Check',
      },
      {
        stage: 'Human approval',
        detail: 'Within pre-authorized 45-min window; no escalation needed.',
        owner: 'Policy Rule',
      },
      {
        stage: 'Verified resolution',
        detail: 'Receiver confirms late bay acceptance by voice.',
        owner: 'Customer Call',
      },
    ],
  },
  {
    id: 'warehouse-waiting',
    label: 'Warehouse waiting',
    shipmentId: 'SHP-4841',
    vehicleId: 'MH-12',
    requiresApproval: false,
    summary:
      'Truck held at gate for 45 minutes; agent coordinates with dock supervisor to clear bay.',
    events: [
      {
        stage: 'Detection',
        detail: 'Geofence dwell timer exceeds 30-minute dock limit.',
        owner: 'Yard GPS',
      },
      {
        stage: 'Voice communication',
        detail: 'Agent calls warehouse supervisor in Hindi with trailer ID.',
        owner: 'Voice AI',
      },
      {
        stage: 'Incident creation',
        detail: 'Logs detention timestamp and gate reference.',
        owner: 'WMS Log',
      },
      {
        stage: 'Recovery planning',
        detail: 'Bay 4 opens in 15 minutes; next stop ETA adjusted.',
        owner: 'Dock Plan',
      },
      {
        stage: 'Human approval',
        detail: 'Downstream customer notified automatically under policy.',
        owner: 'Policy Rule',
      },
      {
        stage: 'Verified resolution',
        detail: 'Truck assigned to Bay 4 and detention clock closed.',
        owner: 'Verified',
      },
    ],
  },
  {
    id: 'driver-unavailable',
    label: 'Driver unavailable',
    shipmentId: 'SHP-4867',
    vehicleId: 'KA-08',
    requiresApproval: true,
    summary: 'Scheduled check-in goes unanswered after 2 retries; escalated to shift supervisor.',
    events: [
      {
        stage: 'Detection',
        detail: 'Morning departure check-in missed by 15 minutes.',
        owner: 'Schedule Trigger',
      },
      {
        stage: 'Voice communication',
        detail: 'Two outbound calls in Kannada receive no answer.',
        owner: 'Voice AI',
      },
      {
        stage: 'Incident creation',
        detail: 'Flags unverified departure on shipment SHP-4867.',
        owner: 'Dispatch Log',
      },
      {
        stage: 'Recovery planning',
        detail: 'Recommends standby driver assignment from Bengaluru hub.',
        owner: 'Roster Check',
      },
      {
        stage: 'Human approval',
        detail: 'Duty manager approves driver swap before dispatch.',
        owner: 'Manager',
      },
      {
        stage: 'Verified resolution',
        detail: 'Standby driver verified and trip departs on schedule.',
        owner: 'Verified',
      },
    ],
  },
  {
    id: 'damaged-shipment',
    label: 'Damaged shipment',
    shipmentId: 'SHP-4890',
    vehicleId: 'TN-14',
    requiresApproval: true,
    summary:
      'Partial pallet damage reported at unloading; claims log and customer replacement queued.',
    events: [
      {
        stage: 'Detection',
        detail: 'Driver triggers inbound exception call at customer dock.',
        owner: 'Inbound Call',
      },
      {
        stage: 'Voice communication',
        detail: 'Captures affected SKU count and seal condition in Tamil.',
        owner: 'Voice AI',
      },
      {
        stage: 'Incident creation',
        detail: 'Logs partial damage exception #SIM-419 with notes.',
        owner: 'Claims Sync',
      },
      {
        stage: 'Recovery planning',
        detail: 'Checks warehouse inventory for replacement dispatch.',
        owner: 'ERP Check',
      },
      {
        stage: 'Human approval',
        detail: 'Account coordinator approves split-delivery recovery.',
        owner: 'Coordinator',
      },
      {
        stage: 'Verified resolution',
        detail: 'Undamaged units signed off and replacement scheduled.',
        owner: 'Verified',
      },
    ],
  },
  {
    id: 'failed-delivery',
    label: 'Failed delivery',
    shipmentId: 'SHP-4903',
    vehicleId: 'KA-03',
    requiresApproval: false,
    summary: 'Receiver gate locked on arrival; agent calls contact to rebook next-day window.',
    events: [
      {
        stage: 'Detection',
        detail: 'Driver reports closed receiving gate on arrival.',
        owner: 'Driver Call',
      },
      {
        stage: 'Voice communication',
        detail: 'Agent calls customer contact in English to confirm options.',
        owner: 'Voice AI',
      },
      {
        stage: 'Incident creation',
        detail: 'Records attempted delivery timestamp and reason.',
        owner: 'TMS Sync',
      },
      {
        stage: 'Recovery planning',
        detail: 'Books 9:00 AM–11:00 AM slot for next morning route.',
        owner: 'Route Plan',
      },
      {
        stage: 'Human approval',
        detail: 'Auto-approved within standard re-attempt policy.',
        owner: 'Policy Rule',
      },
      {
        stage: 'Verified resolution',
        detail: 'Return-to-hub manifest updated and slot confirmed.',
        owner: 'Verified',
      },
    ],
  },
];

export interface WorkflowNodeItem {
  id: string;
  stepType:
    | 'Event trigger'
    | 'Voice call action'
    | 'Conditional decision'
    | 'Business API action'
    | 'Human approval'
    | 'Notifications'
    | 'Retry and escalation'
    | 'Workflow completion';
  title: string;
  rule: string;
  outputPreview: string;
}

export interface SimulatedWorkflowDefinition {
  id: string;
  name: string;
  description: string;
  nodes: ReadonlyArray<WorkflowNodeItem>;
}

export const SIMULATED_WORKFLOWS: ReadonlyArray<SimulatedWorkflowDefinition> = [
  {
    id: 'breakdown-flow',
    name: 'Breakdown recovery workflow',
    description:
      'Triggered by an unscheduled stop; verifies driver status, proposes recovery and seeks approval.',
    nodes: [
      {
        id: 'n1',
        stepType: 'Event trigger',
        title: 'Telematics stop alert',
        rule: 'Trigger when speed == 0 for > 12 min outside authorized rest stops.',
        outputPreview: 'unit: KA-01 · shipment: SHP-4812',
      },
      {
        id: 'n2',
        stepType: 'Voice call action',
        title: 'Call driver in local language',
        rule: 'Dial primary driver phone in Tamil; verify driver ID and shipment ID.',
        outputPreview: 'status: driver_verified · issue: engine_overheat',
      },
      {
        id: 'n3',
        stepType: 'Conditional decision',
        title: 'Evaluate repair vs. tow',
        rule: 'If vehicle immobilized > 45 min, branch to depot replacement workflow.',
        outputPreview: 'branch: depot_replacement_required',
      },
      {
        id: 'n4',
        stepType: 'Business API action',
        title: 'Create incident & hold shipment',
        rule: 'POST /incidents with verified driver notes and GPS coordinates.',
        outputPreview: 'ticket_id: #SIM-402 created',
      },
      {
        id: 'n5',
        stepType: 'Human approval',
        title: 'Dispatcher recovery sign-off',
        rule: 'Require human approval before dispatching a replacement vehicle.',
        outputPreview: 'approval: granted_by_dispatcher',
      },
      {
        id: 'n6',
        stepType: 'Notifications',
        title: 'Update customer ETA & depot',
        rule: 'Call receiver with revised +90 min ETA and alert Salem depot.',
        outputPreview: 'customer_notified: true · depot_alerted: true',
      },
      {
        id: 'n7',
        stepType: 'Retry and escalation',
        title: 'Fallback if call unanswered',
        rule: 'Retry twice at 3-min intervals; escalate to duty desk on no answer.',
        outputPreview: 'retry_count: 0 · escalation_standby: active',
      },
      {
        id: 'n8',
        stepType: 'Workflow completion',
        title: 'Close workflow run',
        rule: 'Mark incident in-recovery and archive transcript summary to TMS.',
        outputPreview: 'workflow_state: completed_simulated',
      },
    ],
  },
  {
    id: 'eta-delay-flow',
    name: 'Shipment delay ETA workflow',
    description:
      'Detects transit slippage, confirms revised arrival with the driver and updates receivers.',
    nodes: [
      {
        id: 'e1',
        stepType: 'Event trigger',
        title: 'ETA slip threshold crossed',
        rule: 'Trigger when projected arrival exceeds promised window by > 25 min.',
        outputPreview: 'unit: TN-09 · delay: +35 min',
      },
      {
        id: 'e2',
        stepType: 'Voice call action',
        title: 'Confirm delay with driver',
        rule: 'Place quick status check in Tamil to verify road conditions.',
        outputPreview: 'cause: toll_congestion · new_eta: 17:30',
      },
      {
        id: 'e3',
        stepType: 'Conditional decision',
        title: 'Check auto-update policy',
        rule: 'If delay < 45 min and bay stays open, proceed without approval.',
        outputPreview: 'branch: auto_notify_customer',
      },
      {
        id: 'e4',
        stepType: 'Business API action',
        title: 'Write revised ETA to TMS',
        rule: 'PATCH /shipments/SHP-4835 with updated delivery window.',
        outputPreview: 'eta_synced: 17:30 IST',
      },
      {
        id: 'e5',
        stepType: 'Human approval',
        title: 'Auto-approved by policy',
        rule: 'No manual sign-off required under 45-minute threshold.',
        outputPreview: 'policy_pass: auto_approved',
      },
      {
        id: 'e6',
        stepType: 'Notifications',
        title: 'Notify customer & dock',
        rule: 'Place outbound confirmation call to receiving contact.',
        outputPreview: 'receiver_confirmed: true',
      },
      {
        id: 'e7',
        stepType: 'Retry and escalation',
        title: 'Escalate if dock closes',
        rule: 'If receiver rejects new window, route immediately to planner.',
        outputPreview: 'escalation_triggered: false',
      },
      {
        id: 'e8',
        stepType: 'Workflow completion',
        title: 'Record confirmation',
        rule: 'Store transcript and customer acknowledgment on shipment.',
        outputPreview: 'workflow_state: completed_simulated',
      },
    ],
  },
];

export interface SimulatedCallRecord {
  id: string;
  vehicleId: string;
  shipmentId: string;
  language: LanguageCode;
  languageLabel: string;
  status: 'Resolved' | 'Pending Approval' | 'Escalated';
  duration: string;
  direction: 'Outbound' | 'Inbound';
  summary: string;
  transcript: ReadonlyArray<{ speaker: 'FleetVoice AI' | 'Driver' | 'Warehouse'; text: string }>;
  outcomes: ReadonlyArray<string>;
  actions: ReadonlyArray<string>;
}

export const SIMULATED_CALL_HISTORY: ReadonlyArray<SimulatedCallRecord> = [
  {
    id: 'call-101',
    vehicleId: 'KA-01',
    shipmentId: 'SHP-4812',
    language: 'ta',
    languageLabel: 'Tamil',
    status: 'Pending Approval',
    duration: '01:18',
    direction: 'Outbound',
    summary:
      'Driver verified near Salem; engine overheating reported and replacement truck requested.',
    transcript: [
      {
        speaker: 'FleetVoice AI',
        text: 'Confirming driver ID for KA-01 on shipment SHP-4812 near Salem.',
      },
      {
        speaker: 'Driver',
        text: 'Verified. Engine is overheating on NH-44. Please alert the depot.',
      },
      {
        speaker: 'FleetVoice AI',
        text: 'Breakdown logged as #SIM-402. Sending recovery request for dispatcher approval.',
      },
    ],
    outcomes: ['Driver & shipment verified', 'Breakdown #SIM-402 logged', 'Salem depot alerted'],
    actions: ['00:12 Driver verified', '00:38 Incident created', '01:05 Approval queued'],
  },
  {
    id: 'call-102',
    vehicleId: 'TN-09',
    shipmentId: 'SHP-4835',
    language: 'en',
    languageLabel: 'English',
    status: 'Resolved',
    duration: '00:54',
    direction: 'Outbound',
    summary: 'Customer notified of 35-minute toll delay and confirmed 5:30 PM dock delivery.',
    transcript: [
      {
        speaker: 'FleetVoice AI',
        text: 'Calling regarding shipment SHP-4835. Traffic near Hosur adds 35 minutes.',
      },
      { speaker: 'Warehouse', text: 'Understood. Bay 2 will remain open until 6:00 PM.' },
      {
        speaker: 'FleetVoice AI',
        text: 'Confirmed. Updating arrival window to 5:30 PM in the schedule.',
      },
    ],
    outcomes: ['Revised ETA accepted', 'TMS updated to 17:30', 'No escalation needed'],
    actions: ['00:10 Delay explained', '00:34 Bay window confirmed', '00:50 Schedule updated'],
  },
  {
    id: 'call-103',
    vehicleId: 'MH-12',
    shipmentId: 'SHP-4841',
    language: 'hi',
    languageLabel: 'Hindi',
    status: 'Resolved',
    duration: '01:04',
    direction: 'Outbound',
    summary: 'Warehouse dock queue cleared by reassigning trailer MH-12 to Bay 4.',
    transcript: [
      {
        speaker: 'FleetVoice AI',
        text: 'Trailer MH-12 for shipment SHP-4841 has waited 45 minutes at Gate B.',
      },
      { speaker: 'Warehouse', text: 'Bay 4 just cleared. Send the driver directly to Bay 4.' },
      {
        speaker: 'FleetVoice AI',
        text: 'Thank you. Updating yard status and notifying the driver.',
      },
    ],
    outcomes: ['Dock Bay 4 assigned', 'Driver notified', 'Detention timer closed'],
    actions: ['00:15 Gate wait verified', '00:42 Bay 4 assigned', '01:01 Driver messaged'],
  },
  {
    id: 'call-104',
    vehicleId: 'KA-08',
    shipmentId: 'SHP-4867',
    language: 'kn',
    languageLabel: 'Kannada',
    status: 'Escalated',
    duration: '00:41',
    direction: 'Outbound',
    summary:
      'Morning departure check-in unanswered after two retries; escalated to duty dispatcher.',
    transcript: [
      {
        speaker: 'FleetVoice AI',
        text: 'Automated departure check-in attempted for KA-08 (Attempt 1 & 2).',
      },
      { speaker: 'Driver', text: 'No response on primary or secondary contact.' },
      {
        speaker: 'FleetVoice AI',
        text: 'Escalating shipment SHP-4867 to duty dispatcher for manual follow-up.',
      },
    ],
    outcomes: ['2 retries completed', 'Duty dispatcher alerted', 'Standby check queued'],
    actions: ['00:00 Attempt 1', '00:22 Retry attempt 2', '00:40 Escalated to human'],
  },
];
