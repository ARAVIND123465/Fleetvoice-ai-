import type { CallPurpose } from '@/types/conversation.types';
import type { TranscriptEntry } from '@/types/call.types';
import type { ToolExecution } from '@/types/agentTool.types';
import type { VoiceLanguage } from '@/types/onboarding.types';
import type { QualityCriterionScore } from '@/types/qualityReview.types';

export type CallSimulationScenarioKey =
  | 'successful-checkin'
  | 'vehicle-breakdown'
  | 'shipment-delay'
  | 'warehouse-waiting'
  | 'customer-eta'
  | 'delivery-confirmation'
  | 'verification-failure'
  | 'tool-failure'
  | 'human-escalation'
  | 'approval-rejection';

export interface DeterministicCallScenario {
  key: CallSimulationScenarioKey;
  title: string;
  purpose: CallPurpose;
  defaultLanguage: VoiceLanguage;
  callerName: string;
  callerRole: 'Driver' | 'Customer' | 'Depot Supervisor';
  agentName: string;
  shipmentId: string;
  vehicleReg: string;
  messages: ReadonlyArray<TranscriptEntry>;
  tools: ReadonlyArray<ToolExecution>;
}

export const DETERMINISTIC_CALL_SCENARIOS: ReadonlyArray<DeterministicCallScenario> = [
  {
    key: 'successful-checkin',
    title: 'Successful driver check-in',
    purpose: 'Driver check-in',
    defaultLanguage: 'Kannada',
    callerName: 'Prakash Gowda',
    callerRole: 'Driver',
    agentName: 'FleetVoice Check-In Agent',
    shipmentId: 'SHP-4824',
    vehicleReg: 'KA-05-LG-4112',
    messages: [
      {
        id: 'sc-chk-1',
        speaker: 'AI Agent',
        timestamp: '00:04',
        secondsOffset: 4,
        language: 'Kannada',
        text: 'ನಮಸ್ಕಾರ ಪ್ರಕಾಶ್, ವಾಹನ KA-05 ಸ್ಥಿತಿ ಮತ್ತು ಪೀಣ್ಯ ತಲುಪುವ ಸಮಯವನ್ನು ದೃಢೀಕರಿಸಿ.',
        englishTranslation:
          'Hello Prakash, please confirm KA-05 corridor status and expected Peenya arrival time.',
        confidencePct: 97,
      },
      {
        id: 'sc-chk-2',
        speaker: 'Caller',
        timestamp: '00:19',
        secondsOffset: 19,
        language: 'Kannada',
        text: 'ಅನಂತಪುರ ದಾಟಿದ್ದೇನೆ. 15:50ಕ್ಕೆ ಪೀಣ್ಯ ಡಿಪೋ ತಲುಪುತ್ತೇನೆ.',
        englishTranslation: 'Crossed Anantapur cleanly. Will reach Peenya Depot at 15:50 IST.',
        confidencePct: 95,
      },
    ],
    tools: [
      {
        id: 'sc-chk-t1',
        toolName: 'verify_driver',
        timestamp: '00:08',
        durationMs: 130,
        status: 'Succeeded',
        relatedEntity: 'Prakash Gowda',
        requiresApproval: false,
        inputParams: { driverName: 'Prakash Gowda', vehicleReg: 'KA-05-LG-4112' },
        outputResult: { verified: true },
        operationalSummary: 'Driver verified.',
      },
    ],
  },
  {
    key: 'vehicle-breakdown',
    title: 'Vehicle breakdown',
    purpose: 'Vehicle breakdown',
    defaultLanguage: 'Tamil',
    callerName: 'Karthik M.',
    callerRole: 'Driver',
    agentName: 'FleetVoice Breakdown Agent',
    shipmentId: 'SHP-4812',
    vehicleReg: 'KA-01-FB-2041',
    messages: [
      {
        id: 'sc-brk-1',
        speaker: 'AI Agent',
        timestamp: '00:04',
        secondsOffset: 4,
        language: 'Tamil',
        text: 'வணக்கம் கார்த்திக், உங்கள் வாகனம் KA-01 சேலம் அருகே நின்றுள்ளது. பாதுகாப்பாக நிறுத்தியுள்ளீர்களா?',
        englishTranslation:
          'Hello Karthik, vehicle KA-01 stopped near Salem. Confirm you are safely parked first.',
        confidencePct: 98,
      },
      {
        id: 'sc-brk-2',
        speaker: 'Caller',
        timestamp: '00:18',
        secondsOffset: 18,
        language: 'Tamil',
        text: 'சாலையோரமாக பாதுகாப்பாக நிறுத்தியுள்ளேன். இன்ஜின் வெப்ப அலாரம் எச்சரிக்கை வந்தது.',
        englishTranslation: 'Parked safely on shoulder. Engine coolant alarm triggered.',
        confidencePct: 94,
      },
    ],
    tools: [
      {
        id: 'sc-brk-t1',
        toolName: 'create_incident',
        timestamp: '00:22',
        durationMs: 180,
        status: 'Succeeded',
        relatedEntity: 'INC-904',
        requiresApproval: false,
        inputParams: { vehicleReg: 'KA-01-FB-2041', severity: 'Critical' },
        outputResult: { incidentId: 'INC-904', status: 'Open' },
        operationalSummary: 'Created breakdown incident INC-904.',
      },
      {
        id: 'sc-brk-t2',
        toolName: 'assign_replacement_vehicle',
        timestamp: '00:28',
        durationMs: 150,
        status: 'Awaiting approval',
        relatedEntity: 'APR-301',
        requiresApproval: true,
        inputParams: { incidentId: 'INC-904', candidateVehicleReg: 'TN-30-BK-1029' },
        outputResult: { status: 'Awaiting approval' },
        operationalSummary: 'Proposed replacement dispatch; awaiting dispatcher confirmation.',
      },
    ],
  },
  {
    key: 'shipment-delay',
    title: 'Shipment delay',
    purpose: 'Shipment delay',
    defaultLanguage: 'English',
    callerName: 'Senthil Kumar',
    callerRole: 'Driver',
    agentName: 'FleetVoice ETA Coordinator',
    shipmentId: 'SHP-4819',
    vehicleReg: 'TN-09-TR-8840',
    messages: [
      {
        id: 'sc-del-1',
        speaker: 'AI Agent',
        timestamp: '00:03',
        secondsOffset: 3,
        language: 'English',
        text: 'Checking SHP-4819 near Sriperumbudur. How many minutes is toll congestion adding?',
        englishTranslation:
          'Checking SHP-4819 near Sriperumbudur. How many minutes is toll congestion adding?',
        confidencePct: 99,
      },
      {
        id: 'sc-del-2',
        speaker: 'Caller',
        timestamp: '00:14',
        secondsOffset: 14,
        language: 'English',
        text: 'About 35 minutes. Expecting Chennai Port Gate 3 arrival at 17:30 IST.',
        englishTranslation: 'About 35 minutes. Expecting Chennai Port Gate 3 arrival at 17:30 IST.',
        confidencePct: 97,
      },
    ],
    tools: [
      {
        id: 'sc-del-t1',
        toolName: 'calculate_revised_eta',
        timestamp: '00:18',
        durationMs: 115,
        status: 'Succeeded',
        relatedEntity: 'SHP-4819',
        requiresApproval: false,
        inputParams: { shipmentId: 'SHP-4819', delayMinutes: 35 },
        outputResult: { revisedEta: '17:30 IST' },
        operationalSummary: 'Calculated revised 17:30 IST arrival window.',
      },
    ],
  },
  {
    key: 'warehouse-waiting',
    title: 'Warehouse waiting',
    purpose: 'Warehouse coordination',
    defaultLanguage: 'Hindi',
    callerName: 'Shamshabad Gate Supervisor',
    callerRole: 'Depot Supervisor',
    agentName: 'FleetVoice Depot Desk',
    shipmentId: 'SHP-4830',
    vehicleReg: 'TS-08-HV-7721',
    messages: [
      {
        id: 'sc-wh-1',
        speaker: 'AI Agent',
        timestamp: '00:05',
        secondsOffset: 5,
        language: 'Hindi',
        text: 'नमस्ते, शिपमेंट SHP-4830 के लिए वाहन TS-08 गेट B पर प्रतीक्षा कर रहा है। कृपया उपलब्ध डॉक बे बताएं।',
        englishTranslation:
          'Namaste, vehicle TS-08 for shipment SHP-4830 is waiting at Gate B. Please share an available dock bay.',
        confidencePct: 96,
      },
      {
        id: 'sc-wh-2',
        speaker: 'Caller',
        timestamp: '00:22',
        secondsOffset: 22,
        language: 'Hindi',
        text: 'बे नंबर 6 अभी खाली है। ड्राइवर को डॉक 6 पर भेज दें।',
        englishTranslation: 'Bay number 6 just cleared. Direct the driver to Dock 6.',
        confidencePct: 95,
      },
    ],
    tools: [
      {
        id: 'sc-wh-t1',
        toolName: 'prepare_depot_notification',
        timestamp: '00:26',
        durationMs: 120,
        status: 'Succeeded',
        relatedEntity: 'Shamshabad Bay 6',
        requiresApproval: false,
        inputParams: { depotName: 'Shamshabad Hub', shipmentId: 'SHP-4830' },
        outputResult: { bayAssigned: 'Bay 6' },
        operationalSummary: 'Bay 6 allocation recorded for SHP-4830.',
      },
    ],
  },
  {
    key: 'customer-eta',
    title: 'Customer ETA request',
    purpose: 'Customer ETA update',
    defaultLanguage: 'English',
    callerName: 'Coromandel Receiving Desk',
    callerRole: 'Customer',
    agentName: 'FleetVoice ETA Coordinator',
    shipmentId: 'SHP-4819',
    vehicleReg: 'TN-09-TR-8840',
    messages: [
      {
        id: 'sc-eta-1',
        speaker: 'Caller',
        timestamp: '00:04',
        secondsOffset: 4,
        language: 'English',
        text: 'Confirming whether SHP-4819 will make our Gate 3 cutoff today.',
        englishTranslation: 'Confirming whether SHP-4819 will make our Gate 3 cutoff today.',
        confidencePct: 98,
      },
    ],
    tools: [],
  },
  {
    key: 'delivery-confirmation',
    title: 'Delivery confirmation',
    purpose: 'Delivery confirmation',
    defaultLanguage: 'English',
    callerName: 'Bengaluru South Receiver',
    callerRole: 'Customer',
    agentName: 'FleetVoice POD Agent',
    shipmentId: 'SHP-4805',
    vehicleReg: 'KA-03-EL-9024',
    messages: [
      {
        id: 'sc-pod-1',
        speaker: 'AI Agent',
        timestamp: '00:05',
        secondsOffset: 5,
        language: 'English',
        text: 'Confirming delivery of shipment SHP-4805. Were all 18 pallets accepted?',
        englishTranslation:
          'Confirming delivery of shipment SHP-4805. Were all 18 pallets accepted?',
        confidencePct: 99,
      },
    ],
    tools: [],
  },
  {
    key: 'verification-failure',
    title: 'Driver verification failure',
    purpose: 'Driver check-in',
    defaultLanguage: 'English',
    callerName: 'Unverified Caller (KA-01)',
    callerRole: 'Driver',
    agentName: 'FleetVoice Breakdown Agent',
    shipmentId: 'SHP-4812',
    vehicleReg: 'KA-01-FB-2041',
    messages: [
      {
        id: 'sc-vf-1',
        speaker: 'AI Agent',
        timestamp: '00:06',
        secondsOffset: 6,
        language: 'English',
        text: 'Verification failed twice. Withholding shipment details and transferring to shift dispatcher.',
        englishTranslation:
          'Verification failed twice. Withholding shipment details and transferring to shift dispatcher.',
        confidencePct: 99,
      },
    ],
    tools: [],
  },
  {
    key: 'tool-failure',
    title: 'Tool execution failure',
    purpose: 'Delivery confirmation',
    defaultLanguage: 'English',
    callerName: 'Chennai Port Clerk',
    callerRole: 'Customer',
    agentName: 'FleetVoice POD Agent',
    shipmentId: 'SHP-4819',
    vehicleReg: 'TN-09-TR-8840',
    messages: [
      {
        id: 'sc-tf-1',
        speaker: 'AI Agent',
        timestamp: '00:08',
        secondsOffset: 8,
        language: 'English',
        text: 'The TMS confirmation tool returned an error, so I have NOT closed SHP-4819. Raising a manual escalation.',
        englishTranslation:
          'The TMS confirmation tool returned an error, so I have NOT closed SHP-4819. Raising a manual escalation.',
        confidencePct: 98,
      },
    ],
    tools: [],
  },
  {
    key: 'human-escalation',
    title: 'Human escalation',
    purpose: 'Vehicle breakdown',
    defaultLanguage: 'Tamil',
    callerName: 'Karthik M.',
    callerRole: 'Driver',
    agentName: 'FleetVoice Breakdown Agent',
    shipmentId: 'SHP-4812',
    vehicleReg: 'KA-01-FB-2041',
    messages: [
      {
        id: 'sc-he-1',
        speaker: 'AI Agent',
        timestamp: '00:06',
        secondsOffset: 6,
        language: 'Tamil',
        text: 'நேரடி டிஸ்பாட்சர் இணைக்கப்படுகிறார்.',
        englishTranslation: 'Connecting live dispatcher for takeover review.',
        confidencePct: 96,
      },
    ],
    tools: [],
  },
  {
    key: 'approval-rejection',
    title: 'Approval rejection',
    purpose: 'Vehicle breakdown',
    defaultLanguage: 'English',
    callerName: 'Salem Depot Coordinator',
    callerRole: 'Depot Supervisor',
    agentName: 'FleetVoice Breakdown Agent',
    shipmentId: 'SHP-4812',
    vehicleReg: 'KA-01-FB-2041',
    messages: [
      {
        id: 'sc-ar-1',
        speaker: 'AI Agent',
        timestamp: '00:06',
        secondsOffset: 6,
        language: 'English',
        text: 'Replacement vehicle proposal APR-301 was rejected by Operations and cancelled safely.',
        englishTranslation:
          'Replacement vehicle proposal APR-301 was rejected by Operations and cancelled safely.',
        confidencePct: 99,
      },
    ],
    tools: [],
  },
];

export const QUALITY_CRITERIA_TEMPLATE: ReadonlyArray<QualityCriterionScore> = [
  { key: 'greeting_quality', label: 'Greeting quality & consent disclosure', passed: true },
  { key: 'driver_safety_verification', label: 'Driver safety verification', passed: true },
  { key: 'identity_verification', label: 'Identity verification', passed: true },
  { key: 'information_accuracy', label: 'Information accuracy', passed: true },
  { key: 'conversation_clarity', label: 'Conversation clarity', passed: true },
  { key: 'tool_execution_correctness', label: 'Tool execution correctness', passed: true },
  { key: 'policy_compliance', label: 'Policy compliance', passed: true },
  { key: 'approval_compliance', label: 'Approval compliance', passed: true },
  { key: 'escalation_correctness', label: 'Escalation correctness', passed: true },
  { key: 'resolution_completeness', label: 'Resolution completeness', passed: true },
];
