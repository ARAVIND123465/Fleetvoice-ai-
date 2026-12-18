import type { MCPServer, MCPToolExecution } from '@/types/mcp.types';

export const INITIAL_MCP_SERVERS: ReadonlyArray<MCPServer> = [
  {
    id: 'MCP-101',
    workspaceId: 'ws-primary',
    name: 'FleetVoice Logistics Control MCP',
    description:
      'Standardized mock MCP server exposing read-only telemetry lookups, incident drafting, and approval-gated dispatch requests.',
    endpointPlaceholder: 'https://mcp-sandbox.fleetvoice-demo.example/stream (Planned)',
    transport: 'Streamable HTTP (Planned)',
    authPreference: 'Bearer Token',
    connectionTimeoutMs: 3000,
    requestTimeoutMs: 8000,
    maxRetries: 2,
    status: 'Simulated connected',
    capabilitiesEnabled: { tools: true, resources: true, prompts: true },
    connectedAgentIds: ['agt-breakdown-01', 'agt-eta-04'],
    connectedWorkflowIds: ['WF-201'],
    lastDiscoveredAt: 'Today, 14:00 IST',
    tools: [
      {
        id: 'mcpt-1',
        serverId: 'MCP-101',
        name: 'get_shipment_details',
        description: 'Retrieves shipment status, assigned vehicle, and active incident identifier.',
        inputSchemaJson:
          '{ "type": "object", "required": ["shipment_id"], "properties": { "shipment_id": { "type": "string" } } }',
        expectedOutputSchemaJson:
          '{ "shipment_id": "string", "status": "string", "vehicle_id": "string", "incident_id": "string", "source": "simulation" }',
        sampleInputJson: '{\n  "shipment_id": "SHP-4812"\n}',
        sampleOutputJson:
          '{\n  "shipment_id": "SHP-4812",\n  "status": "delayed",\n  "vehicle_id": "VEH-1024",\n  "incident_id": "INC-1024",\n  "source": "simulation"\n}',
        permissionRequirements: ['read:operations'],
        riskClassification: 'Low (Read-Only)',
        requiresApproval: false,
        enabled: true,
        reviewedByHuman: true,
      },
      {
        id: 'mcpt-2',
        serverId: 'MCP-101',
        name: 'get_vehicle_location',
        description: 'Fetches illustrative vehicle coordinates and route segment telemetry.',
        inputSchemaJson:
          '{ "type": "object", "required": ["vehicle_id"], "properties": { "vehicle_id": { "type": "string" } } }',
        expectedOutputSchemaJson:
          '{ "vehicle_id": "string", "corridor": "string", "speedKmh": "number" }',
        sampleInputJson: '{\n  "vehicle_id": "KA-01-FB-2041"\n}',
        sampleOutputJson:
          '{\n  "vehicle_id": "KA-01-FB-2041",\n  "corridor": "NH-44 Salem Toll",\n  "speedKmh": 0,\n  "source": "simulation"\n}',
        permissionRequirements: ['read:fleet'],
        riskClassification: 'Low (Read-Only)',
        requiresApproval: false,
        enabled: true,
        reviewedByHuman: true,
      },
      {
        id: 'mcpt-3',
        serverId: 'MCP-101',
        name: 'get_customer_information',
        description:
          'Reads consignee delivery window and preferred notification language (no PII leaks).',
        inputSchemaJson:
          '{ "type": "object", "required": ["customer_id"], "properties": { "customer_id": { "type": "string" } } }',
        expectedOutputSchemaJson:
          '{ "customer_id": "string", "accountName": "string", "language": "string" }',
        sampleInputJson: '{\n  "customer_id": "CUST-DEC-01"\n}',
        sampleOutputJson:
          '{\n  "customer_id": "CUST-DEC-01",\n  "accountName": "Deccan Retail Distribution",\n  "language": "English",\n  "source": "simulation"\n}',
        permissionRequirements: ['read:operations'],
        riskClassification: 'Low (Read-Only)',
        requiresApproval: false,
        enabled: true,
        reviewedByHuman: true,
      },
      {
        id: 'mcpt-4',
        serverId: 'MCP-101',
        name: 'get_warehouse_status',
        description: 'Returns Gate B dock queue duration and open transfer bay availability.',
        inputSchemaJson:
          '{ "type": "object", "required": ["depot_code"], "properties": { "depot_code": { "type": "string" } } }',
        expectedOutputSchemaJson:
          '{ "depot_code": "string", "waitingMinutes": "number", "openBays": "number" }',
        sampleInputJson: '{\n  "depot_code": "HOSUR-GATE-B"\n}',
        sampleOutputJson:
          '{\n  "depot_code": "HOSUR-GATE-B",\n  "waitingMinutes": 46,\n  "openBays": 2,\n  "source": "simulation"\n}',
        permissionRequirements: ['read:operations'],
        riskClassification: 'Low (Read-Only)',
        requiresApproval: false,
        enabled: true,
        reviewedByHuman: true,
      },
      {
        id: 'mcpt-5',
        serverId: 'MCP-101',
        name: 'create_incident',
        description:
          'Creates a structured incident exception record tied to a shipment or vehicle.',
        inputSchemaJson:
          '{ "type": "object", "required": ["shipment_id", "summary"], "properties": { "shipment_id": { "type": "string" }, "summary": { "type": "string" } } }',
        expectedOutputSchemaJson: '{ "incident_id": "string", "status": "Reported" }',
        sampleInputJson:
          '{\n  "shipment_id": "SHP-4812",\n  "summary": "Coolant pressure alert on NH-44"\n}',
        sampleOutputJson:
          '{\n  "incident_id": "INC-905",\n  "status": "Reported",\n  "source": "simulation"\n}',
        permissionRequirements: ['write:incident'],
        riskClassification: 'Medium (Draft Action)',
        requiresApproval: false,
        enabled: true,
        reviewedByHuman: true,
      },
      {
        id: 'mcpt-6',
        serverId: 'MCP-101',
        name: 'prepare_customer_notification',
        description:
          'Prepares customer ETA delay advisory requiring Dispatcher sign-off for >45m delays.',
        inputSchemaJson:
          '{ "type": "object", "required": ["shipment_id", "delay_minutes"], "properties": { "shipment_id": { "type": "string" }, "delay_minutes": { "type": "number" } } }',
        expectedOutputSchemaJson: '{ "status": "Awaiting approval", "approvalId": "string" }',
        sampleInputJson: '{\n  "shipment_id": "SHP-4812",\n  "delay_minutes": 95\n}',
        sampleOutputJson:
          '{\n  "status": "Awaiting approval",\n  "approvalId": "APR-MCP-301",\n  "source": "simulation"\n}',
        permissionRequirements: ['write:eta', 'request:approval'],
        riskClassification: 'High (Approval Mandatory)',
        requiresApproval: true,
        enabled: true,
        reviewedByHuman: true,
      },
      {
        id: 'mcpt-7',
        serverId: 'MCP-101',
        name: 'search_company_documents',
        description:
          'Queries Task 16 Knowledge Base published SOPs with verifiable source citations.',
        inputSchemaJson:
          '{ "type": "object", "required": ["query"], "properties": { "query": { "type": "string" } } }',
        expectedOutputSchemaJson: '{ "citations": "array", "publishedOnly": true }',
        sampleInputJson: '{\n  "query": "highway breakdown recovery approval"\n}',
        sampleOutputJson:
          '{\n  "citations": ["Breakdown Recovery SOP Section 2"],\n  "publishedOnly": true,\n  "source": "simulation"\n}',
        permissionRequirements: ['read:operations'],
        riskClassification: 'Low (Read-Only)',
        requiresApproval: false,
        enabled: true,
        reviewedByHuman: true,
      },
      {
        id: 'mcpt-8',
        serverId: 'MCP-101',
        name: 'prepare_freight_booking_request',
        description:
          'High-impact replacement carrier booking request. Disabled by default until administrator review.',
        inputSchemaJson:
          '{ "type": "object", "required": ["shipment_id", "corridor"], "properties": { "shipment_id": { "type": "string" }, "corridor": { "type": "string" } } }',
        expectedOutputSchemaJson: '{ "bookingDraftId": "string", "requiresHumanApproval": true }',
        sampleInputJson: '{\n  "shipment_id": "SHP-4812",\n  "corridor": "Salem -> Coimbatore"\n}',
        sampleOutputJson:
          '{\n  "bookingDraftId": "FRT-DRAFT-201",\n  "requiresHumanApproval": true,\n  "source": "simulation"\n}',
        permissionRequirements: ['write:booking', 'request:approval'],
        riskClassification: 'High (Approval Mandatory)',
        requiresApproval: true,
        enabled: false,
        reviewedByHuman: false,
      },
      {
        id: 'mcpt-9',
        serverId: 'MCP-101',
        name: 'request_human_approval',
        description:
          'Enqueues a supervised approval ticket in the Approval Center before critical actions.',
        inputSchemaJson:
          '{ "type": "object", "required": ["action_title"], "properties": { "action_title": { "type": "string" } } }',
        expectedOutputSchemaJson: '{ "approvalId": "string", "status": "Pending" }',
        sampleInputJson: '{\n  "action_title": "Assign TN-30-BK-1029 Standby Recovery Truck"\n}',
        sampleOutputJson:
          '{\n  "approvalId": "APR-MCP-309",\n  "status": "Pending",\n  "source": "simulation"\n}',
        permissionRequirements: ['request:approval'],
        riskClassification: 'High (Approval Mandatory)',
        requiresApproval: true,
        enabled: true,
        reviewedByHuman: true,
      },
    ],
    resources: [
      {
        id: 'mcpr-1',
        serverId: 'MCP-101',
        name: 'NH-44 Breakdown SOP Resource',
        uriPlaceholder: 'logistics://sops/breakdown-recovery/v2.1',
        description: 'Bundled read-only resource fixture linking active highway stoppage rules.',
        mimeType: 'text/markdown',
        accessPreference: 'Workspace Scoped',
        examplePreviewText:
          '# Breakdown Triage\nAlways confirm safe shoulder parking before dispatching recovery approval requests.',
      },
      {
        id: 'mcpr-2',
        serverId: 'MCP-101',
        name: 'South Corridor Depot Directory',
        uriPlaceholder: 'logistics://depots/south-corridor',
        description:
          'Illustrative JSON fixture listing Hosur, Salem, and Coimbatore shift transfer docks.',
        mimeType: 'application/json',
        accessPreference: 'Read-Only Preview',
        examplePreviewText: '{"depots":["Salem Bypass","Hosur Gate B","Coimbatore North"]}',
      },
    ],
    prompts: [
      {
        id: 'mcpp-1',
        serverId: 'MCP-101',
        name: 'driver_breakdown_triage_prompt',
        description: 'Structured intake prompt checklist for driver stoppage verification.',
        requiredArgs: ['vehicle_id', 'language'],
        optionalArgs: ['shipment_id'],
        examplePromptPreview:
          'Verify caller on {{vehicle_id}} in {{language}}. Confirm safe highway parking before logging breakdown.',
        untrustedExternalNotice:
          'Untrusted external template preview — cannot bypass FleetVoice system guardrails or human approvals.',
      },
    ],
  },
  {
    id: 'MCP-201',
    workspaceId: 'ws-west-freight',
    name: 'West Hub Yard & E-Way MCP Server',
    description: 'Scoped West Corridor MCP capability preview for Pune–Mumbai dispatchers.',
    endpointPlaceholder: 'stdio://west-hub-mcp-preview (Planned Local Mode)',
    transport: 'Local stdio preview (Planned)',
    authPreference: 'None',
    connectionTimeoutMs: 2500,
    requestTimeoutMs: 6000,
    maxRetries: 1,
    status: 'Planned preview',
    capabilitiesEnabled: { tools: true, resources: false, prompts: false },
    connectedAgentIds: ['agt-west-01'],
    connectedWorkflowIds: [],
    lastDiscoveredAt: 'Dec 18, 2026',
    tools: [
      {
        id: 'mcpt-w1',
        serverId: 'MCP-201',
        name: 'get_shipment_details',
        description: 'Reads West Hub linehaul shipment & e-way window fixture.',
        inputSchemaJson:
          '{ "type": "object", "required": ["shipment_id"], "properties": { "shipment_id": { "type": "string" } } }',
        expectedOutputSchemaJson:
          '{ "shipment_id": "string", "status": "string", "source": "simulation" }',
        sampleInputJson: '{\n  "shipment_id": "SHP-WEST-11"\n}',
        sampleOutputJson:
          '{\n  "shipment_id": "SHP-WEST-11",\n  "status": "in_transit",\n  "source": "simulation"\n}',
        permissionRequirements: ['read:operations'],
        riskClassification: 'Low (Read-Only)',
        requiresApproval: false,
        enabled: true,
        reviewedByHuman: true,
      },
    ],
    resources: [],
    prompts: [],
  },
];

export const INITIAL_MCP_EXECUTIONS: ReadonlyArray<MCPToolExecution> = [
  {
    id: 'MCPE-701',
    workspaceId: 'ws-primary',
    serverId: 'MCP-101',
    toolName: 'get_shipment_details',
    argumentsJson: '{\n  "shipment_id": "SHP-4812"\n}',
    status: 'Completed (Sim)',
    durationMs: 118,
    outputJson:
      '{\n  "shipment_id": "SHP-4812",\n  "status": "delayed",\n  "vehicle_id": "VEH-1024",\n  "incident_id": "INC-1024",\n  "source": "simulation"\n}',
    executedAt: 'Today, 14:12 IST',
  },
];
