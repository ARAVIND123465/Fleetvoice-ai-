import type { BusinessTool } from '@/types/agentTool.types';
import type { KnowledgeSource } from '@/types/voiceAgent.types';

export const BUSINESS_TOOLS_REGISTRY: ReadonlyArray<BusinessTool> = [
  {
    id: 'verify_driver',
    name: 'verify_driver',
    displayName: 'Verify Driver Identity',
    description: 'Verifies caller identity against assigned driver ID and last 4 license digits.',
    category: 'Verification & Lookup',
    permissions: ['read:fleet'],
    requiresApproval: false,
    inputSchemaJson: '{ "driverName": "string", "vehicleReg": "string", "pinLast4": "string" }',
    outputSchemaJson: '{ "verified": "boolean", "driverId": "string", "language": "string" }',
    sampleInputJson:
      '{\n  "driverName": "Karthik M.",\n  "vehicleReg": "KA-01-FB-2041",\n  "pinLast4": "4812"\n}',
    sampleOutputJson: '{\n  "verified": true,\n  "driverId": "DRV-104",\n  "language": "Tamil"\n}',
  },
  {
    id: 'get_vehicle_details',
    name: 'get_vehicle_details',
    displayName: 'Get Vehicle Details',
    description: 'Fetches simulated vehicle class, depot assignment, and roadside coverage plan.',
    category: 'Verification & Lookup',
    permissions: ['read:fleet'],
    requiresApproval: false,
    inputSchemaJson: '{ "vehicleReg": "string" }',
    outputSchemaJson: '{ "vehicleClass": "string", "homeDepot": "string", "status": "string" }',
    sampleInputJson: '{\n  "vehicleReg": "KA-01-FB-2041"\n}',
    sampleOutputJson:
      '{\n  "vehicleClass": "Heavy Truck (16T)",\n  "homeDepot": "Bengaluru Peenya",\n  "status": "Stopped"\n}',
  },
  {
    id: 'get_shipment_details',
    name: 'get_shipment_details',
    displayName: 'Get Shipment Details',
    description: 'Reads origin, destination, cargo type, and SLA delivery window.',
    category: 'Verification & Lookup',
    permissions: ['read:shipment'],
    requiresApproval: false,
    inputSchemaJson: '{ "shipmentId": "string" }',
    outputSchemaJson: '{ "customer": "string", "destination": "string", "slaWindow": "string" }',
    sampleInputJson: '{\n  "shipmentId": "SHP-4812"\n}',
    sampleOutputJson:
      '{\n  "customer": "Deccan Retail Distribution",\n  "destination": "Coimbatore Hub",\n  "slaWindow": "14:30 - 15:00 IST"\n}',
  },
  {
    id: 'get_shipment_status',
    name: 'get_shipment_status',
    displayName: 'Get Shipment Status',
    description: 'Returns latest milestone state and current ETA variance for an order.',
    category: 'Verification & Lookup',
    permissions: ['read:shipment'],
    requiresApproval: false,
    inputSchemaJson: '{ "shipmentId": "string" }',
    outputSchemaJson: '{ "status": "string", "delayMinutes": "number" }',
    sampleInputJson: '{\n  "shipmentId": "SHP-4819"\n}',
    sampleOutputJson: '{\n  "status": "Delayed",\n  "delayMinutes": 35\n}',
  },
  {
    id: 'get_driver_location',
    name: 'get_driver_location',
    displayName: 'Get Driver Location',
    description: 'Retrieves latest illustrative corridor checkpoint recorded for the unit.',
    category: 'Verification & Lookup',
    permissions: ['read:fleet'],
    requiresApproval: false,
    inputSchemaJson: '{ "vehicleReg": "string" }',
    outputSchemaJson: '{ "corridor": "string", "lastCheckpoint": "string" }',
    sampleInputJson: '{\n  "vehicleReg": "KA-05-LG-4112"\n}',
    sampleOutputJson: '{\n  "corridor": "NH-44 South",\n  "lastCheckpoint": "Anantapur Bypass"\n}',
  },
  {
    id: 'create_incident',
    name: 'create_incident',
    displayName: 'Create Incident Record',
    description:
      'Creates a structured breakdown, delay, or dock waiting incident in workspace queue.',
    category: 'Incident Management',
    permissions: ['write:incident'],
    requiresApproval: false,
    inputSchemaJson:
      '{ "category": "string", "vehicleReg": "string", "severity": "string", "summary": "string" }',
    outputSchemaJson: '{ "incidentId": "string", "status": "Open" }',
    sampleInputJson:
      '{\n  "category": "Vehicle breakdown",\n  "vehicleReg": "KA-01-FB-2041",\n  "severity": "Critical",\n  "summary": "Coolant overheat near Salem Toll"\n}',
    sampleOutputJson: '{\n  "incidentId": "INC-904",\n  "status": "Open"\n}',
  },
  {
    id: 'update_incident_status',
    name: 'update_incident_status',
    displayName: 'Update Incident Status',
    description:
      'Appends caller verification notes and moves incident into In Recovery or Resolved.',
    category: 'Incident Management',
    permissions: ['write:incident'],
    requiresApproval: false,
    inputSchemaJson: '{ "incidentId": "string", "status": "string", "note": "string" }',
    outputSchemaJson: '{ "updated": "boolean", "incidentId": "string" }',
    sampleInputJson:
      '{\n  "incidentId": "INC-901",\n  "status": "Acknowledged",\n  "note": "Dock extended window"\n}',
    sampleOutputJson: '{\n  "updated": true,\n  "incidentId": "INC-901"\n}',
  },
  {
    id: 'calculate_revised_eta',
    name: 'calculate_revised_eta',
    displayName: 'Calculate Revised ETA',
    description: 'Computes updated delivery window given delay duration or transfer leg.',
    category: 'Dispatch & Notifications',
    permissions: ['write:eta'],
    requiresApproval: false,
    inputSchemaJson: '{ "shipmentId": "string", "delayMinutes": "number" }',
    outputSchemaJson: '{ "revisedEta": "string", "slaBreach": "boolean" }',
    sampleInputJson: '{\n  "shipmentId": "SHP-4819",\n  "delayMinutes": 35\n}',
    sampleOutputJson: '{\n  "revisedEta": "17:30 IST",\n  "slaBreach": true\n}',
  },
  {
    id: 'prepare_depot_notification',
    name: 'prepare_depot_notification',
    displayName: 'Prepare Depot Notification',
    description: 'Drafts bay reassignment or standby dock briefing for the nearest regional depot.',
    category: 'Dispatch & Notifications',
    permissions: ['write:eta'],
    requiresApproval: false,
    inputSchemaJson: '{ "depotName": "string", "shipmentId": "string", "reason": "string" }',
    outputSchemaJson: '{ "draftId": "string", "queuedForDepot": "string" }',
    sampleInputJson:
      '{\n  "depotName": "Salem Depot",\n  "shipmentId": "SHP-4812",\n  "reason": "Cross-dock transfer candidate"\n}',
    sampleOutputJson: '{\n  "draftId": "DEP-209",\n  "queuedForDepot": "Salem Depot"\n}',
  },
  {
    id: 'prepare_customer_notification',
    name: 'prepare_customer_notification',
    displayName: 'Prepare Customer Notification',
    description:
      'Prepares revised ETA advisory for customer dock contact (approval required on major delays).',
    category: 'Dispatch & Notifications',
    permissions: ['write:eta', 'request:approval'],
    requiresApproval: true,
    inputSchemaJson: '{ "shipmentId": "string", "revisedEta": "string", "channel": "string" }',
    outputSchemaJson: '{ "approvalRequired": true, "draftMessage": "string" }',
    sampleInputJson:
      '{\n  "shipmentId": "SHP-4812",\n  "revisedEta": "16:45 IST",\n  "channel": "SMS + Email"\n}',
    sampleOutputJson:
      '{\n  "approvalRequired": true,\n  "draftMessage": "SHP-4812 delayed due to Salem recovery; revised ETA 16:45 IST."\n}',
  },
  {
    id: 'request_human_approval',
    name: 'request_human_approval',
    displayName: 'Request Human Approval',
    description:
      'Creates a pending approval item in Human Approval Center for recovery dispatch or expense.',
    category: 'Approvals & Recovery',
    permissions: ['request:approval'],
    requiresApproval: true,
    inputSchemaJson:
      '{ "actionType": "string", "incidentId": "string", "impactSummary": "string" }',
    outputSchemaJson: '{ "approvalRequestId": "string", "status": "Awaiting approval" }',
    sampleInputJson:
      '{\n  "actionType": "assign_replacement_vehicle",\n  "incidentId": "INC-904",\n  "impactSummary": "Limits SHP-4812 delay to +95m"\n}',
    sampleOutputJson: '{\n  "approvalRequestId": "APR-301",\n  "status": "Awaiting approval"\n}',
  },
  {
    id: 'assign_replacement_vehicle',
    name: 'assign_replacement_vehicle',
    displayName: 'Assign Replacement Vehicle',
    description:
      'Proposes replacement truck dispatch from nearby hub; locked behind mandatory human approval.',
    category: 'Approvals & Recovery',
    permissions: ['request:approval'],
    requiresApproval: true,
    inputSchemaJson: '{ "incidentId": "string", "candidateVehicleReg": "string" }',
    outputSchemaJson: '{ "status": "Awaiting approval", "candidateVehicleReg": "string" }',
    sampleInputJson: '{\n  "incidentId": "INC-904",\n  "candidateVehicleReg": "TN-30-BK-1029"\n}',
    sampleOutputJson:
      '{\n  "status": "Awaiting approval",\n  "candidateVehicleReg": "TN-30-BK-1029"\n}',
  },
  {
    id: 'record_delivery_confirmation',
    name: 'record_delivery_confirmation',
    displayName: 'Record Delivery Confirmation',
    description: 'Captures receiver name, pallet count, and verbal exception notes at unloading.',
    category: 'Dispatch & Notifications',
    permissions: ['write:eta'],
    requiresApproval: false,
    inputSchemaJson:
      '{ "shipmentId": "string", "palletsAccepted": "number", "receiverName": "string" }',
    outputSchemaJson: '{ "podRecorded": "boolean", "timestamp": "string" }',
    sampleInputJson:
      '{\n  "shipmentId": "SHP-4805",\n  "palletsAccepted": 18,\n  "receiverName": "Anand S."\n}',
    sampleOutputJson: '{\n  "podRecorded": true,\n  "timestamp": "13:15 IST"\n}',
  },
  {
    id: 'escalate_to_dispatcher',
    name: 'escalate_to_dispatcher',
    displayName: 'Escalate to Dispatcher',
    description:
      'Hands off verification failures, safety emergencies, or tool errors to shift lead.',
    category: 'Approvals & Recovery',
    permissions: ['write:incident'],
    requiresApproval: false,
    inputSchemaJson: '{ "reason": "string", "priority": "string" }',
    outputSchemaJson: '{ "escalatedTo": "string", "queueTicket": "string" }',
    sampleInputJson:
      '{\n  "reason": "Driver failed identity verification twice",\n  "priority": "High"\n}',
    sampleOutputJson:
      '{\n  "escalatedTo": "Night Shift Dispatcher",\n  "queueTicket": "ESC-412"\n}',
  },
  {
    id: 'create_freight_booking_request',
    name: 'create_freight_booking_request',
    displayName: 'Create Freight Booking Request',
    description:
      'Logs structured spot-lane freight inquiry details for commercial dispatch quoting.',
    category: 'Dispatch & Notifications',
    permissions: ['write:booking'],
    requiresApproval: true,
    inputSchemaJson: '{ "origin": "string", "destination": "string", "tonnage": "number" }',
    outputSchemaJson: '{ "bookingRef": "string", "status": "Awaiting approval" }',
    sampleInputJson:
      '{\n  "origin": "Bengaluru Peenya",\n  "destination": "Hyderabad Hub",\n  "tonnage": 14\n}',
    sampleOutputJson: '{\n  "bookingRef": "FBK-118",\n  "status": "Awaiting approval"\n}',
  },
];

export const MOCK_KNOWLEDGE_SOURCES: ReadonlyArray<KnowledgeSource> = [
  {
    id: 'kb-policy-01',
    title: 'Driver Safety & Highway Stoppage Policy',
    category: 'Company policies',
    documentVersion: 'v2.4',
    updatedAt: 'Dec 2026',
    status: 'Verified Snapshot',
    excerpt:
      'Agents must always ask whether the vehicle is parked clear of active highway lanes before collecting diagnostics or scheduling breakdown recovery.',
  },
  {
    id: 'kb-driver-sop-02',
    title: 'Shift Check-In & Verification Script SOP',
    category: 'Driver operating procedures',
    documentVersion: 'v3.1',
    updatedAt: 'Nov 2026',
    status: 'Verified Snapshot',
    excerpt:
      'Confirm driver full name and last 4 shipment digits prior to sharing destination bay codes or customer dock contacts.',
  },
  {
    id: 'kb-breakdown-03',
    title: 'NH-44 & NH-48 Breakdown Recovery Playbook',
    category: 'Breakdown response procedures',
    documentVersion: 'v1.9',
    updatedAt: 'Dec 2026',
    status: 'Verified Snapshot',
    excerpt:
      'For heavy trucks halted > 30 mins within 60km of Salem or Hosur depots, draft a replacement vehicle request and require Dispatcher sign-off.',
  },
  {
    id: 'kb-shipment-04',
    title: 'Cold-Chain & High-Value Cargo Handling Manual',
    category: 'Shipment handling instructions',
    documentVersion: 'v2.0',
    updatedAt: 'Oct 2026',
    status: 'Verified Snapshot',
    excerpt:
      'Chilled freight exceeding +2C deviation must escalate immediately to Operations Manager with priority recovery approval.',
  },
  {
    id: 'kb-warehouse-05',
    title: 'Regional Depot Dock & Gate Dwell Procedures',
    category: 'Warehouse procedures',
    documentVersion: 'v1.6',
    updatedAt: 'Dec 2026',
    status: 'Verified Snapshot',
    excerpt:
      'When trailer waiting exceeds 30 minutes at Gate B, notify dock supervisor and propose alternate open bays.',
  },
  {
    id: 'kb-customer-06',
    title: 'Customer ETA Notification & SLA Communication Policy',
    category: 'Customer support policies',
    documentVersion: 'v2.2',
    updatedAt: 'Nov 2026',
    status: 'Verified Snapshot',
    excerpt:
      'Automated outbound customer ETA advisories under 45 minutes are permitted; delays exceeding 45 minutes require supervisor confirmation.',
  },
  {
    id: 'kb-escalation-07',
    title: 'Exception Escalation Matrix & Fallback Rules',
    category: 'Escalation guidelines',
    documentVersion: 'v3.0',
    updatedAt: 'Dec 2026',
    status: 'Verified Snapshot',
    excerpt:
      'Escalate unanswered check-ins after 2 retries, tool failures, and verification mismatches directly to the active shift dispatcher.',
  },
];
