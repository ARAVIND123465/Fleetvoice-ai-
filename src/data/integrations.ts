export type IntegrationCategory =
  | 'All'
  | 'TMS'
  | 'GPS & Telematics'
  | 'ERP'
  | 'CRM'
  | 'Communication'
  | 'REST APIs'
  | 'Webhooks'
  | 'MCP Servers';

export interface IntegrationItem {
  id: string;
  name: string;
  category: Exclude<IntegrationCategory, 'All'>;
  status: 'Simulated' | 'Planned';
  summary: string;
  syncDirection: string;
  sampleTrigger: string;
  capabilities: ReadonlyArray<string>;
}

export const INTEGRATION_CATEGORIES: ReadonlyArray<IntegrationCategory> = [
  'All',
  'TMS',
  'GPS & Telematics',
  'ERP',
  'CRM',
  'Communication',
  'REST APIs',
  'Webhooks',
  'MCP Servers',
];

export const INTEGRATION_ITEMS: ReadonlyArray<IntegrationItem> = [
  {
    id: 'tms-dispatch',
    name: 'Transport Management Sync',
    category: 'TMS',
    status: 'Simulated',
    summary: 'Reads active shipment legs and writes verified ETAs, delay codes and driver notes.',
    syncDirection: 'Bidirectional (Simulated)',
    sampleTrigger: 'shipment.eta_slipped → Outbound driver & customer calls',
    capabilities: ['Shipment lookup by ID', 'ETA patch updates', 'Incident ticket attachment'],
  },
  {
    id: 'gps-telematics',
    name: 'Fleet GPS & Telematics Feed',
    category: 'GPS & Telematics',
    status: 'Simulated',
    summary: 'Monitors unscheduled highway stops, geofence dwells and speed anomalies.',
    syncDirection: 'Inbound Events (Simulated)',
    sampleTrigger: 'vehicle.stop_unscheduled → Breakdown verification call',
    capabilities: ['Stop duration triggers', 'Yard dwell detection', 'Route corridor context'],
  },
  {
    id: 'erp-orders',
    name: 'Enterprise ERP Connector',
    category: 'ERP',
    status: 'Planned',
    summary:
      'Syncs order fulfillment milestones, split-delivery approvals and replacement stock checks.',
    syncDirection: 'Bidirectional (Planned)',
    sampleTrigger: 'order.partial_damage → Replacement inventory check',
    capabilities: ['Order reference lookup', 'Approval status sync', 'Claims reference logging'],
  },
  {
    id: 'crm-accounts',
    name: 'Customer & Account CRM',
    category: 'CRM',
    status: 'Planned',
    summary:
      'Logs customer ETA calls, contact preferences and escalation notes on account records.',
    syncDirection: 'Outbound Write (Planned)',
    sampleTrigger: 'call.customer_updated → Timeline activity logged',
    capabilities: ['Preferred language lookup', 'Delivery contact sync', 'Call summary notes'],
  },
  {
    id: 'comm-messaging',
    name: 'SMS & WhatsApp Confirmations',
    category: 'Communication',
    status: 'Simulated',
    summary: 'Follows voice calls with written ETA confirmations and dock slot references.',
    syncDirection: 'Outbound Notification (Simulated)',
    sampleTrigger: 'eta.confirmed_by_voice → Written ETA summary sent',
    capabilities: ['Multilingual message templates', 'Ticket reference links', 'Driver bay alerts'],
  },
  {
    id: 'rest-api',
    name: 'FleetVoice REST API',
    category: 'REST APIs',
    status: 'Planned',
    summary:
      'Programmatic endpoints to trigger outbound check-ins, inspect calls and fetch summaries.',
    syncDirection: 'REST HTTPS (Planned)',
    sampleTrigger: 'POST /v1/calls/outbound → Initiates driver verification',
    capabilities: ['Typed JSON payloads', 'Idempotent call triggers', 'Transcript retrieval'],
  },
  {
    id: 'webhooks',
    name: 'Signed Event Webhooks',
    category: 'Webhooks',
    status: 'Simulated',
    summary:
      'Delivers real-time notifications when calls complete, escalate or await human approval.',
    syncDirection: 'Outbound Push (Simulated)',
    sampleTrigger: 'incident.approval_required → Pushes to dispatcher queue',
    capabilities: ['Event filtering', 'Structured JSON summaries', 'Retry policy support'],
  },
  {
    id: 'mcp-servers',
    name: 'Logistics MCP Server Bridge',
    category: 'MCP Servers',
    status: 'Planned',
    summary:
      'Exposes authorized fleet lookup and ticket tools over Model Context Protocol schemas.',
    syncDirection: 'Tool Protocol (Planned)',
    sampleTrigger: 'tool.lookup_shipment → Retrieves verified stop & receiver info',
    capabilities: ['Scoped read/write tools', 'Policy approval gates', 'Audit trail metadata'],
  },
];
