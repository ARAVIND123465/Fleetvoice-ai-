import { createDefaultSafetyConfig } from './voiceProfiles.mock';
import type { BusinessToolId } from '@/types/agentTool.types';
import type { AgentCategory, AgentConfiguration, AgentTemplate } from '@/types/voiceAgent.types';

function buildConfig(overrides: {
  defaultLanguage?: 'English' | 'Tamil' | 'Hindi' | 'Kannada';
  supportedLanguages?: Array<'English' | 'Tamil' | 'Hindi' | 'Kannada'>;
  voiceProfileId?: string;
  openingGreeting: string;
  closingMessage: string;
  role: string;
  primaryObjective: string;
  businessContext: string;
  infoToCollect: string;
  workflowSteps: string;
  allowedActions: string;
  prohibitedActions: string;
  escalationConditions: string;
  systemInstructions: string;
  enabledToolIds: BusinessToolId[];
  knowledgeSourceIds: string[];
}): AgentConfiguration {
  return {
    voice: {
      defaultLanguage: overrides.defaultLanguage ?? 'English',
      supportedLanguages: overrides.supportedLanguages ?? ['English', 'Tamil', 'Hindi', 'Kannada'],
      autoDetectLanguage: true,
      voiceProfileId: overrides.voiceProfileId ?? 'vp-en-arjun',
      speakingSpeed: 1.0,
      tone: 'Calm & Operational',
      responseStyle: 'Structured Confirmation',
      interruptionHandling: 'Pause & Listen Immediately',
      pronunciationNotes: 'Pronounce NH-44, SHP codes, and KA/TN vehicle plates digit by digit.',
      openingGreeting: overrides.openingGreeting,
      closingMessage: overrides.closingMessage,
    },
    model: {
      provider: 'Google Gemini',
      modelId: 'gemini-2.5-flash-live',
      temperature: 0.2,
      maxTokens: 450,
      responseTimeoutSec: 10,
      contextPreference: 'Compact Logistics State',
      fallbackProvider: 'OpenAI',
      fallbackModelId: 'gpt-4o-mini',
    },
    instructions: {
      role: overrides.role,
      primaryObjective: overrides.primaryObjective,
      businessContext: overrides.businessContext,
      conversationOpening: overrides.openingGreeting,
      infoToCollect: overrides.infoToCollect,
      workflowSteps: overrides.workflowSteps,
      allowedActions: overrides.allowedActions,
      prohibitedActions: overrides.prohibitedActions,
      escalationConditions: overrides.escalationConditions,
      conversationClosing: overrides.closingMessage,
      systemInstructions: overrides.systemInstructions,
    },
    enabledToolIds: overrides.enabledToolIds,
    knowledgeSourceIds: overrides.knowledgeSourceIds,
    callSettings: {
      inboundEnabled: true,
      outboundEnabled: true,
      browserVoiceEnabled: true,
      maxCallDurationSec: 420,
      silenceTimeoutSec: 12,
      retryAttempts: 2,
      operatingHours: '24/7 Continuous Operations',
      timeZone: 'Asia/Kolkata (IST, UTC+05:30)',
      recordCalls: true,
      recordingConsentMessage:
        'This call may be logged for logistics dispatch verification and quality assurance.',
      humanTransferPreference: 'Warm transfer to Shift Dispatcher on failed verification',
    },
    safety: createDefaultSafetyConfig(),
  };
}

function makeTemplate(params: {
  id: string;
  name: string;
  category: AgentCategory;
  description: string;
  businessPurpose: string;
  exampleConversation: ReadonlyArray<{ speaker: 'Agent' | 'Caller'; line: string }>;
  config: AgentConfiguration;
}): AgentTemplate {
  return {
    id: params.id,
    name: params.name,
    category: params.category,
    description: params.description,
    businessPurpose: params.businessPurpose,
    exampleConversation: params.exampleConversation,
    recommendedConfig: params.config,
  };
}

export const VOICE_AGENT_TEMPLATES: ReadonlyArray<AgentTemplate> = [
  makeTemplate({
    id: 'tpl-driver-checkin',
    name: 'Driver Check-in Agent',
    category: 'Driver Check-in',
    description: 'Automates scheduled highway milestone and rest-compliance check-in calls.',
    businessPurpose:
      'Replace manual dispatcher check-in calls across long-haul corridors in Tamil, Hindi, Kannada, and English.',
    exampleConversation: [
      {
        speaker: 'Agent',
        line: 'Hello Prakash, please confirm your current corridor milestone and expected arrival at Peenya.',
      },
      {
        speaker: 'Caller',
        line: 'Crossed Anantapur bypass smoothly. Expecting Peenya depot by 15:50 IST.',
      },
    ],
    config: buildConfig({
      defaultLanguage: 'Kannada',
      voiceProfileId: 'vp-kn-deepa',
      openingGreeting:
        'Hello, this is FleetVoice Check-In calling to verify your corridor milestone and expected depot arrival.',
      closingMessage: 'Thank you, drive safely. Dispatch records have been updated.',
      role: 'Scheduled Driver Check-in Voice Agent',
      primaryObjective:
        'Verify driver identity, rest compliance, corridor checkpoint, and confirm arrival schedule.',
      businessContext: 'Outbound highway compliance calls every 4 hours on active regional lanes.',
      infoToCollect:
        'Driver verification, current highway checkpoint, fuel/rest status, ETA check.',
      workflowSteps:
        'Verify driver -> Check location & status -> Update ETA or flag delay if >15 mins.',
      allowedActions:
        'verify_driver, get_shipment_details, get_driver_location, calculate_revised_eta',
      prohibitedActions: 'Never alter customer SLAs without tool verification.',
      escalationConditions:
        'Driver unresponsive after 2 retries or reports medical/vehicle emergency.',
      systemInstructions:
        'You are a driver check-in voice agent. Verify the driver identity first, confirm their highway checkpoint and rest status, and record whether the shipment remains on schedule. Escalate immediately if verification fails or an unscheduled stoppage is reported.',
      enabledToolIds: [
        'verify_driver',
        'get_shipment_details',
        'get_driver_location',
        'calculate_revised_eta',
        'escalate_to_dispatcher',
      ],
      knowledgeSourceIds: ['kb-policy-01', 'kb-driver-sop-02'],
    }),
  }),
  makeTemplate({
    id: 'tpl-breakdown',
    name: 'Breakdown Assistance Agent',
    category: 'Breakdown Assistance',
    description:
      'Guides stopped drivers through safety checks, logs incidents, and requests recovery approval.',
    businessPurpose:
      'Cut roadside breakdown coordination time when GPS shows unexpected stoppages on NH corridors.',
    exampleConversation: [
      {
        speaker: 'Agent',
        line: 'Vanakkam Karthik, your vehicle KA-01 is stationary near Salem Toll. Confirm you are safely parked first.',
      },
      {
        speaker: 'Caller',
        line: 'Parked safely on the shoulder. Coolant warning light came on 10 minutes ago.',
      },
    ],
    config: buildConfig({
      defaultLanguage: 'Tamil',
      voiceProfileId: 'vp-ta-kavya',
      openingGreeting:
        'Hello, this is FleetVoice Breakdown Assistance. First, please confirm that your vehicle is safely parked off the main lane.',
      closingMessage:
        'Incident details have been queued for your dispatcher. Keep your hazard lights on and remain safe.',
      role: 'Logistics Breakdown Assistance Voice Agent',
      primaryObjective:
        'Confirm driver safety, verify identity and shipment, log a breakdown incident, and request human approval for recovery.',
      businessContext:
        'Triggered when telematics detects unscheduled stoppage exceeding 15 minutes.',
      infoToCollect: 'Safe parking status, fault symptom, exact landmark, cargo security.',
      workflowSteps:
        'Safety check -> verify_driver -> get_vehicle_details -> create_incident -> prepare_depot_notification -> request_human_approval.',
      allowedActions:
        'verify_driver, get_vehicle_details, get_shipment_details, create_incident, prepare_depot_notification, request_human_approval, escalate_to_dispatcher',
      prohibitedActions:
        'Never dispatch roadside assistance, replacement trucks, or external towing without request_human_approval.',
      escalationConditions: 'Injury, accident, cold-chain thermal alarm, or verification failure.',
      systemInstructions:
        'You are a logistics breakdown assistance voice agent. Confirm that the driver is safely parked before continuing. Verify the driver identity and assigned shipment. Collect breakdown information, create an incident record, and prepare recovery options. Request human approval before dispatching assistance or assigning a replacement vehicle. Never claim an action has succeeded unless the corresponding business tool confirms success.',
      enabledToolIds: [
        'verify_driver',
        'get_vehicle_details',
        'get_shipment_details',
        'create_incident',
        'prepare_depot_notification',
        'request_human_approval',
        'assign_replacement_vehicle',
        'escalate_to_dispatcher',
      ],
      knowledgeSourceIds: ['kb-policy-01', 'kb-breakdown-03', 'kb-escalation-07'],
    }),
  }),
  makeTemplate({
    id: 'tpl-shipment-tracking',
    name: 'Shipment Tracking Agent',
    category: 'Shipment Tracking',
    description: 'Handles transit exception checks, delay cause capture, and ETA recalculation.',
    businessPurpose:
      'Track in-flight shipment legs and keep dispatch & receivers aligned when traffic shifts.',
    exampleConversation: [
      {
        speaker: 'Agent',
        line: 'Checking on SHP-4819 near Sriperumbudur. Are toll queues still adding 35 minutes?',
      },
      {
        speaker: 'Caller',
        line: 'Yes, expect Gate 3 arrival around 17:30 IST.',
      },
    ],
    config: buildConfig({
      defaultLanguage: 'English',
      voiceProfileId: 'vp-en-arjun',
      openingGreeting: 'Hello, calling regarding active shipment tracking and arrival timing.',
      closingMessage: 'Your shipment milestone and revised ETA have been logged.',
      role: 'Shipment Tracking & Delay Voice Agent',
      primaryObjective:
        'Verify transit status, recalculate ETA, and queue customer advisory when delayed.',
      businessContext: 'Monitors highway legs approaching customer dock deadlines.',
      infoToCollect: 'Shipment ID verification, delay cause, revised ETA.',
      workflowSteps:
        'get_shipment_status -> calculate_revised_eta -> prepare_customer_notification.',
      allowedActions:
        'get_shipment_details, get_shipment_status, calculate_revised_eta, prepare_customer_notification',
      prohibitedActions: 'Never waive detention penalties automatically.',
      escalationConditions: 'Delay exceeds 60 minutes or cargo integrity concern.',
      systemInstructions:
        'You are a shipment tracking voice agent. Check current shipment status, calculate revised ETA from verified driver inputs, and prepare customer notifications when delivery windows shift.',
      enabledToolIds: [
        'verify_driver',
        'get_shipment_details',
        'get_shipment_status',
        'calculate_revised_eta',
        'prepare_customer_notification',
      ],
      knowledgeSourceIds: ['kb-shipment-04', 'kb-customer-06'],
    }),
  }),
  makeTemplate({
    id: 'tpl-warehouse',
    name: 'Warehouse Coordination Agent',
    category: 'Warehouse Coordination',
    description:
      'Resolves dock gate waiting times and coordinates bay reassignments with depot supervisors.',
    businessPurpose:
      'Eliminate idle trailer wait time at crowded hubs through automated Hindi/English depot calls.',
    exampleConversation: [
      {
        speaker: 'Agent',
        line: 'Namaste, vehicle TS-08 for SHP-4830 has waited 35 minutes at Gate B. Is an open dock bay available?',
      },
      {
        speaker: 'Caller',
        line: 'Send the driver directly to Bay 6 now.',
      },
    ],
    config: buildConfig({
      defaultLanguage: 'Hindi',
      voiceProfileId: 'vp-hi-rohit',
      openingGreeting:
        'Namaste, this is FleetVoice Depot Desk coordinating dock bay clearance for an arriving trailer.',
      closingMessage: 'Thank you, we have notified the driver of the assigned dock bay.',
      role: 'Warehouse & Dock Coordination Voice Agent',
      primaryObjective:
        'Resolve gate dwell bottlenecks and confirm bay allocations with warehouse teams.',
      businessContext: 'Triggered when trailer idle dwell at depot gates exceeds 25 minutes.',
      infoToCollect: 'Available bay number, gate instructions, expected unloading start.',
      workflowSteps:
        'get_shipment_details -> prepare_depot_notification -> update_incident_status.',
      allowedActions:
        'get_shipment_details, get_vehicle_details, prepare_depot_notification, update_incident_status',
      prohibitedActions: 'Do not confirm bay shifts without depot supervisor verbal confirmation.',
      escalationConditions: 'Wait exceeds 60 minutes or cold-chain dock unavailable.',
      systemInstructions:
        'You are a warehouse coordination voice agent. Call the depot supervisor when a truck is delayed at the gate, capture the assigned loading bay, and update the incident status once confirmed.',
      enabledToolIds: [
        'get_vehicle_details',
        'get_shipment_details',
        'prepare_depot_notification',
        'update_incident_status',
        'escalate_to_dispatcher',
      ],
      knowledgeSourceIds: ['kb-warehouse-05', 'kb-escalation-07'],
    }),
  }),
  makeTemplate({
    id: 'tpl-customer-support',
    name: 'Customer Support Agent',
    category: 'Customer Support',
    description: 'Delivers proactive delivery ETA updates and captures dock receiver readiness.',
    businessPurpose:
      'Keep enterprise receivers informed about revised ETAs before trucks miss dock cut-offs.',
    exampleConversation: [
      {
        speaker: 'Agent',
        line: 'Hello, calling regarding shipment SHP-4819. Revised arrival is 17:30 IST. Can Gate 3 stay open?',
      },
      { speaker: 'Caller', line: 'Yes, Gate 3 is open until 18:15 IST.' },
    ],
    config: buildConfig({
      defaultLanguage: 'English',
      voiceProfileId: 'vp-en-arjun',
      openingGreeting:
        'Hello, this is FleetVoice Customer Desk calling with a live delivery arrival update.',
      closingMessage: 'Thank you for confirming your receiving dock slot.',
      role: 'Customer Delivery ETA & Support Agent',
      primaryObjective: 'Share verified ETA updates and confirm receiving gate acceptance.',
      businessContext: 'Proactive outbound and inbound customer inquiries on scheduled deliveries.',
      infoToCollect: 'Receiver name, extended gate availability, special dock note.',
      workflowSteps:
        'get_shipment_status -> calculate_revised_eta -> prepare_customer_notification.',
      allowedActions:
        'get_shipment_details, get_shipment_status, calculate_revised_eta, prepare_customer_notification',
      prohibitedActions: 'Never promise financial credits without human supervisor approval.',
      escalationConditions: 'Customer refuses late delivery or requests SLA escalation.',
      systemInstructions:
        'You are a customer logistics support agent. Share only verified shipment status and revised ETA milestones, confirm receiver gate readiness, and route compensation or refusal disputes to human approval.',
      enabledToolIds: [
        'get_shipment_details',
        'get_shipment_status',
        'calculate_revised_eta',
        'prepare_customer_notification',
        'request_human_approval',
      ],
      knowledgeSourceIds: ['kb-customer-06', 'kb-escalation-07'],
    }),
  }),
  makeTemplate({
    id: 'tpl-pod',
    name: 'Delivery Confirmation Agent',
    category: 'Delivery Confirmation',
    description: 'Captures verbal proof-of-delivery pallet counts and receiver exception notes.',
    businessPurpose:
      'Accelerate invoicing closure by verifying unloading counts immediately at destination.',
    exampleConversation: [
      { speaker: 'Agent', line: 'Confirming delivery of SHP-4805. Were all 18 pallets accepted?' },
      { speaker: 'Caller', line: 'Yes, 18 pallets signed with one outer carton note.' },
    ],
    config: buildConfig({
      defaultLanguage: 'English',
      voiceProfileId: 'vp-en-arjun',
      openingGreeting:
        'Hello, this is FleetVoice POD Desk calling to record delivery confirmation at your dock.',
      closingMessage: 'Delivery confirmation has been logged. Thank you.',
      role: 'Proof of Delivery Voice Agent',
      primaryObjective: 'Verify unloaded pallet count, receiver identity, and damage exceptions.',
      businessContext: 'Post-arrival check with dock receiver or driver.',
      infoToCollect: 'Receiver full name, pallet count accepted, any damage/shortage remarks.',
      workflowSteps:
        'get_shipment_details -> record_delivery_confirmation -> create_incident (if damaged).',
      allowedActions: 'get_shipment_details, record_delivery_confirmation, create_incident',
      prohibitedActions:
        'Never close shipment with unresolved shortage without logging an incident.',
      escalationConditions: 'Receiver rejects cargo or reports major damage.',
      systemInstructions:
        'You are a delivery confirmation voice agent. Confirm shipment ID, receiver name, and unloaded pallet count using record_delivery_confirmation. If shortage or damage is reported, create an incident immediately.',
      enabledToolIds: [
        'get_shipment_details',
        'record_delivery_confirmation',
        'create_incident',
        'escalate_to_dispatcher',
      ],
      knowledgeSourceIds: ['kb-shipment-04', 'kb-driver-sop-02'],
    }),
  }),
  makeTemplate({
    id: 'tpl-freight-booking',
    name: 'Freight Booking Agent',
    category: 'Freight Booking',
    description:
      'Qualifies inbound freight lane requests, tonnage, pickup schedules, and drafts booking requests.',
    businessPurpose:
      'Capture structured spot-freight booking intakes cleanly after hours without losing leads.',
    exampleConversation: [
      {
        speaker: 'Agent',
        line: 'Hello, I can prepare a freight booking request. Please share pickup city, destination, and tonnage.',
      },
      { speaker: 'Caller', line: '14 tonnes from Bengaluru Peenya to Hyderabad tomorrow 8 AM.' },
    ],
    config: buildConfig({
      defaultLanguage: 'English',
      voiceProfileId: 'vp-en-arjun',
      openingGreeting: 'Hello, welcome to FleetVoice Freight Intake. How can I schedule your load?',
      closingMessage: 'Your booking request is queued for commercial dispatch confirmation.',
      role: 'Freight Booking Intake Voice Agent',
      primaryObjective:
        'Collect lane origin, destination, cargo weight, vehicle class, and create a booking draft.',
      businessContext: 'Inbound customer freight booking queue.',
      infoToCollect: 'Origin, destination, cargo tonnage, pickup date/window, special handling.',
      workflowSteps:
        'Collect intake -> create_freight_booking_request -> queue for dispatch pricing.',
      allowedActions: 'create_freight_booking_request, request_human_approval',
      prohibitedActions: 'Never quote binding contract freight rates without dispatch approval.',
      escalationConditions:
        'Hazardous goods or oversized heavy lift exceeding standard fleet capacity.',
      systemInstructions:
        'You are a freight booking intake voice agent. Collect origin, destination, tonnage, and pickup window, then submit create_freight_booking_request for dispatcher review. Never quote binding rates autonomously.',
      enabledToolIds: [
        'create_freight_booking_request',
        'request_human_approval',
        'escalate_to_dispatcher',
      ],
      knowledgeSourceIds: ['kb-policy-01', 'kb-shipment-04'],
    }),
  }),
  makeTemplate({
    id: 'tpl-incident-escalation',
    name: 'Incident Escalation Agent',
    category: 'Incident Escalation',
    description:
      'Triages critical cargo exceptions, failed verifications, and urgent operator handoffs.',
    businessPurpose:
      'Coordinate rapid human triage when automated workflows hit critical thresholds.',
    exampleConversation: [
      {
        speaker: 'Agent',
        line: 'Critical temperature alert on KL-01. Confirming auxiliary cooling while escalating to Operations Manager.',
      },
      { speaker: 'Caller', line: 'Parked near Thrissur, auxiliary unit running.' },
    ],
    config: buildConfig({
      defaultLanguage: 'English',
      voiceProfileId: 'vp-en-arjun',
      openingGreeting:
        'Hello, this is FleetVoice Priority Escalation. I am logging critical details for immediate dispatcher review.',
      closingMessage: 'Your escalation ticket is active; a shift supervisor is joining shortly.',
      role: 'Critical Incident Escalation Voice Agent',
      primaryObjective: 'Capture emergency context rapidly and transfer to human decision-makers.',
      businessContext: 'High-severity SLA breaches, reefer alarms, and safety events.',
      infoToCollect: 'Driver safety status, immediate cargo risk, nearest landmark.',
      workflowSteps: 'create_incident -> request_human_approval -> escalate_to_dispatcher.',
      allowedActions:
        'verify_driver, create_incident, request_human_approval, escalate_to_dispatcher',
      prohibitedActions: 'Never delay human handoff during emergencies.',
      escalationConditions: 'Always escalate Critical severity incidents immediately.',
      systemInstructions:
        'You are a critical incident escalation voice agent. Confirm human safety first, capture concise exception state, create or update the incident, and execute escalate_to_dispatcher immediately.',
      enabledToolIds: [
        'verify_driver',
        'create_incident',
        'update_incident_status',
        'request_human_approval',
        'escalate_to_dispatcher',
      ],
      knowledgeSourceIds: ['kb-policy-01', 'kb-breakdown-03', 'kb-escalation-07'],
    }),
  }),
  makeTemplate({
    id: 'tpl-custom',
    name: 'Custom Voice Agent',
    category: 'Custom',
    description:
      'Clean enterprise starting template with mandatory safety guardrails pre-configured.',
    businessPurpose:
      'Build a tailored regional logistics voice workflow while preserving mandatory approval & consent safeguards.',
    exampleConversation: [
      {
        speaker: 'Agent',
        line: 'Hello, this is FleetVoice AI assisting with your logistics inquiry.',
      },
      { speaker: 'Caller', line: 'Checking pickup dock readiness for our evening truck.' },
    ],
    config: buildConfig({
      defaultLanguage: 'English',
      voiceProfileId: 'vp-en-arjun',
      openingGreeting: 'Hello, this is FleetVoice AI calling from logistics operations.',
      closingMessage: 'Thank you for speaking with FleetVoice AI.',
      role: 'Custom Logistics Voice Agent',
      primaryObjective:
        'Assist drivers, depots, or customers according to custom workspace procedures.',
      businessContext: 'Custom operational workflow configured by workspace administrators.',
      infoToCollect: 'Caller identity, shipment or vehicle reference, operational request.',
      workflowSteps: 'Verify caller -> Look up entity -> Perform authorized read/draft actions.',
      allowedActions:
        'verify_driver, get_vehicle_details, get_shipment_details, escalate_to_dispatcher',
      prohibitedActions: 'Never confirm unexecuted actions or bypass mandatory approvals.',
      escalationConditions: 'Caller requests human operator or verification fails.',
      systemInstructions:
        'You are a custom FleetVoice AI logistics assistant. Verify caller identity, confirm factual entity data with configured tools, and escalate any sensitive action through human approval.',
      enabledToolIds: [
        'verify_driver',
        'get_vehicle_details',
        'get_shipment_details',
        'escalate_to_dispatcher',
      ],
      knowledgeSourceIds: ['kb-policy-01'],
    }),
  }),
];
