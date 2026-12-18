import type { APIConnector, MockResponsePreset } from '@/types/apiConnector.types';

export const INITIAL_API_CONNECTORS: ReadonlyArray<APIConnector> = [
  {
    id: 'API-101',
    workspaceId: 'ws-primary',
    name: 'South Corridor Sandbox TMS REST API',
    baseUrlPlaceholder: 'https://sandbox-tms.fleetvoice-demo.example/v1',
    authMethod: 'Bearer Token',
    timeoutMs: 4000,
    maxRetries: 2,
    createdBy: 'Aravindhan R.',
    lastUpdated: 'Dec 18, 2026',
    endpoints: [
      {
        id: 'ep-101',
        name: 'Get Shipment Details',
        method: 'GET',
        path: '/shipments/SHP-4812',
        description: 'Fetches simulated shipment leg, ETA, and assigned vehicle payload.',
        headers: [
          { key: 'Accept', value: 'application/json' },
          { key: 'Authorization', value: 'Bearer [MANAGED_IN_BACKEND_VAULT]' },
        ],
        queryParams: [{ key: 'include_stops', value: 'true' }],
        pathParams: [{ key: 'shipmentId', value: 'SHP-4812' }],
        sampleRequestBodyJson: '{}',
        expectedResponseSchemaJson:
          '{\n  "shipment_id": "SHP-4812",\n  "status": "Delayed",\n  "vehicle_id": "KA-01-FB-2041"\n}',
        defaultPreset: '200 Successful',
      },
      {
        id: 'ep-102',
        name: 'Propose Revised ETA Update',
        method: 'PATCH',
        path: '/shipments/SHP-4812/eta',
        description: 'Prepares a staged ETA modification (requires Dispatcher approval).',
        headers: [{ key: 'Content-Type', value: 'application/json' }],
        queryParams: [],
        pathParams: [{ key: 'shipmentId', value: 'SHP-4812' }],
        sampleRequestBodyJson:
          '{\n  "revisedEta": "2026-12-18T17:30:00+05:30",\n  "reason": "Salem Coolant Overheat Transfer",\n  "requiresHumanApproval": true\n}',
        expectedResponseSchemaJson: '{\n  "queued": true,\n  "approvalRequired": true\n}',
        defaultPreset: '200 Successful',
      },
    ],
  },
  {
    id: 'API-201',
    workspaceId: 'ws-west-freight',
    name: 'West Hub E-Way Validation REST API',
    baseUrlPlaceholder: 'https://west-eway.fleetvoice-demo.example/v1',
    authMethod: 'API Key',
    timeoutMs: 3500,
    maxRetries: 1,
    createdBy: 'Sanjay P.',
    lastUpdated: 'Dec 18, 2026',
    endpoints: [
      {
        id: 'ep-201',
        name: 'Validate E-Way Window',
        method: 'POST',
        path: '/eway/validate',
        description: 'Checks mock GST transit validity for Pune–Mumbai trailers.',
        headers: [{ key: 'Content-Type', value: 'application/json' }],
        queryParams: [],
        pathParams: [],
        sampleRequestBodyJson: '{\n  "ewayNo": "EWB-881204",\n  "vehicleReg": "MH-12-TR-3091"\n}',
        expectedResponseSchemaJson: '{"valid":true,"hoursRemaining":6}',
        defaultPreset: '200 Successful',
      },
    ],
  },
];

export const MOCK_HTTP_PRESET_OUTPUTS: Readonly<
  Record<MockResponsePreset, { code: number; latencyMs: number; body: Record<string, unknown> }>
> = {
  '200 Successful': {
    code: 200,
    latencyMs: 128,
    body: {
      ok: true,
      simulated: true,
      shipment_id: 'SHP-4812',
      status: 'Delayed',
      vehicle_id: 'KA-01-FB-2041',
      incident_id: 'INC-904',
      note: 'Returned locally from FleetVoice mock HTTP responder (zero real network traffic).',
    },
  },
  '201 Created': {
    code: 201,
    latencyMs: 164,
    body: {
      ok: true,
      createdId: 'SIM-REC-409',
      simulated: true,
      message: 'Mock resource staged for review.',
    },
  },
  '400 Invalid request': {
    code: 400,
    latencyMs: 74,
    body: {
      ok: false,
      error: 'VALIDATION_ERROR',
      message: 'Simulated 400 Bad Request: Missing required external_order_id field.',
    },
  },
  '401 Unauthorized': {
    code: 401,
    latencyMs: 62,
    body: {
      ok: false,
      error: 'UNAUTHORIZED_SIMULATION',
      message: 'Simulated 401: Backend vault bearer reference missing or expired.',
    },
  },
  '403 Forbidden': {
    code: 403,
    latencyMs: 69,
    body: {
      ok: false,
      error: 'FORBIDDEN_SCOPE',
      message: 'Simulated 403: Connection is configured in Read-Only mode.',
    },
  },
  '404 Not found': {
    code: 404,
    latencyMs: 81,
    body: {
      ok: false,
      error: 'ENTITY_NOT_FOUND',
      message: 'Simulated 404: Shipment identifier not found in demo fixture.',
    },
  },
  '429 Rate limited': {
    code: 429,
    latencyMs: 95,
    body: {
      ok: false,
      error: 'RATE_LIMITED',
      retryAfterSeconds: 30,
      message: 'Simulated 429: Upstream provider burst limit exceeded.',
    },
  },
  '500 Server error': {
    code: 500,
    latencyMs: 210,
    body: {
      ok: false,
      error: 'UPSTREAM_500_SIM',
      message: 'Simulated 500 Internal Server Error for bounded retry testing.',
    },
  },
  Timeout: {
    code: 504,
    latencyMs: 4000,
    body: {
      ok: false,
      error: 'TIMEOUT_SIMULATION',
      message: 'Simulated request exceeded 4000ms timeout budget cleanly.',
    },
  },
};
