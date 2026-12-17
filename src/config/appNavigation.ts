import type { AppNavGroupConfig } from '@/types/navigation.types';

export const APP_NAV_GROUPS: ReadonlyArray<AppNavGroupConfig> = [
  {
    id: 'overview',
    label: 'Overview',
    items: [
      {
        id: 'dashboard',
        label: 'AI Operations Control Tower',
        to: '/app/dashboard',
        icon: 'layout-dashboard',
        description: 'Live overview of fleet calls, incidents and approvals.',
      },
    ],
  },
  {
    id: 'voice-intelligence',
    label: 'Voice Intelligence',
    items: [
      {
        id: 'voice-agents',
        label: 'Voice Agent Studio',
        to: '/app/voice-agents',
        icon: 'bot',
        description: 'Configure multilingual voice agent prompts and rules.',
      },
      {
        id: 'live-calls',
        label: 'Live Calls',
        to: '/app/live-calls',
        icon: 'phone-call',
        description: 'Monitor active inbound and outbound driver calls.',
      },
      {
        id: 'conversations',
        label: 'Conversation History',
        to: '/app/conversations',
        icon: 'message-square',
        description: 'Review transcripts, call summaries and outcomes.',
      },
    ],
  },
  {
    id: 'logistics-operations',
    label: 'Logistics Operations',
    items: [
      {
        id: 'fleet',
        label: 'Fleet and Vehicles',
        to: '/app/fleet',
        icon: 'truck',
        description: 'Vehicle directory, maintenance flags and availability.',
      },
      {
        id: 'drivers',
        label: 'Drivers',
        to: '/app/drivers',
        icon: 'users',
        description: 'Driver directory, preferred languages and schedules.',
      },
      {
        id: 'shipments',
        label: 'Shipments',
        to: '/app/shipments',
        icon: 'package',
        description: 'Shipment legs, ETAs and dock appointment status.',
      },
      {
        id: 'trips',
        label: 'Trips',
        to: '/app/trips',
        icon: 'route',
        description: 'Multi-stop corridor journeys and cargo manifests.',
      },
      {
        id: 'customers',
        label: 'Customers',
        to: '/app/customers',
        icon: 'users',
        description: 'Enterprise accounts and voice notification preferences.',
      },
      {
        id: 'warehouses',
        label: 'Warehouses and Depots',
        to: '/app/warehouses',
        icon: 'building-2',
        description: 'Facilities, staging yards and dock gate schedules.',
      },
      {
        id: 'tracking',
        label: 'Live Fleet Tracking',
        to: '/app/tracking',
        icon: 'map-pin',
        description: 'Real-world corridor map and exception alerts.',
      },
      {
        id: 'incidents',
        label: 'Incident Management',
        to: '/app/incidents',
        icon: 'alert-triangle',
        description: 'Track breakdowns, delays and recovery actions.',
      },
    ],
  },
  {
    id: 'ai-automation',
    label: 'AI and Automation',
    items: [
      {
        id: 'workflows',
        label: 'Workflow Builder',
        to: '/app/workflows',
        icon: 'workflow',
        description: 'Define event triggers, branches and API actions.',
      },
      {
        id: 'knowledge-base',
        label: 'Knowledge Base',
        to: '/app/knowledge-base',
        icon: 'book-open',
        description: 'Depot SOPs, escalation policies and script playbooks.',
      },
      {
        id: 'approvals',
        label: 'Approval Center',
        to: '/app/approvals',
        icon: 'shield-check',
        description: 'Approve or reject AI-proposed recovery dispatches.',
      },
    ],
  },
  {
    id: 'intelligence',
    label: 'Intelligence',
    items: [
      {
        id: 'analytics',
        label: 'Analytics',
        to: '/app/analytics',
        icon: 'bar-chart-3',
        description: 'Call volume, resolution trends and language metrics.',
      },
      {
        id: 'predictions',
        label: 'Predictive Intelligence',
        to: '/app/predictions',
        icon: 'trending-up',
        description: 'Corridor delay risk and proactive check-in signals.',
      },
    ],
  },
  {
    id: 'workspace',
    label: 'Workspace',
    items: [
      {
        id: 'integrations',
        label: 'Integrations',
        to: '/app/integrations',
        icon: 'plug',
        description: 'Manage TMS, telematics, ERP and webhook connections.',
      },
      {
        id: 'team',
        label: 'Team Management',
        to: '/app/team',
        icon: 'user-cog',
        description: 'Manage organization members and role permissions.',
      },
      {
        id: 'billing',
        label: 'Subscription and Billing',
        to: '/app/billing',
        icon: 'credit-card',
        description: 'Plan tier, usage metrics and billing contacts.',
      },
      {
        id: 'audit-logs',
        label: 'Audit Logs',
        to: '/app/audit-logs',
        icon: 'file-text',
        description: 'Inspect recorded configuration and approval events.',
      },
      {
        id: 'settings',
        label: 'Settings',
        to: '/app/settings',
        icon: 'settings',
        description: 'Organization profile, hours and recording rules.',
      },
    ],
  },
];

export const ROUTE_TITLES: Readonly<Record<string, string>> = {
  '/app/dashboard': 'AI Operations Control Tower',
  '/app/voice-agents': 'Voice Agent Studio',
  '/app/live-calls': 'Live Calls',
  '/app/conversations': 'Conversation History',
  '/app/fleet': 'Fleet and Vehicles',
  '/app/drivers': 'Drivers',
  '/app/shipments': 'Shipments',
  '/app/trips': 'Trips',
  '/app/customers': 'Customers',
  '/app/warehouses': 'Warehouses and Depots',
  '/app/tracking': 'Live Fleet Tracking',
  '/app/incidents': 'Incident Management',
  '/app/workflows': 'Workflow Builder',
  '/app/knowledge-base': 'Knowledge Base',
  '/app/approvals': 'Approval Center',
  '/app/analytics': 'Analytics',
  '/app/predictions': 'Predictive Intelligence',
  '/app/integrations': 'Integrations',
  '/app/team': 'Team Management',
  '/app/billing': 'Subscription and Billing',
  '/app/audit-logs': 'Audit Logs',
  '/app/settings': 'Workspace Settings',
  '/app/profile': 'My Profile',
  '/app/notifications': 'Notifications',
};

export function resolveAppRouteTitle(pathname: string): string {
  if (ROUTE_TITLES[pathname]) return ROUTE_TITLES[pathname];
  if (pathname === '/app/voice-agents/templates') return 'Voice Agent Templates';
  if (pathname === '/app/voice-agents/create') return 'Create Voice Agent';
  if (pathname.startsWith('/app/voice-agents/')) {
    if (pathname.endsWith('/test')) return 'Agent Testing Playground';
    if (pathname.endsWith('/versions')) return 'Agent Version History';
    if (pathname.endsWith('/analytics')) return 'Agent Analytics Preview';
    return 'Configure Voice Agent';
  }
  if (pathname.startsWith('/app/live-calls/')) return 'Live Call Detail';
  if (pathname === '/app/conversations/analytics') return 'Conversation Analytics';
  if (pathname === '/app/conversations/quality-review') return 'Quality Review';
  if (pathname === '/app/conversations/campaigns') return 'Outbound Campaigns Preview';
  if (pathname.startsWith('/app/conversations/')) return 'Conversation Detail';
  if (pathname === '/app/fleet/create') return 'Add Simulated Vehicle';
  if (pathname === '/app/fleet/maintenance') return 'Vehicle Maintenance';
  if (pathname === '/app/fleet/assignments') return 'Vehicle and Driver Assignments';
  if (pathname === '/app/fleet/documents') return 'Fleet Document Metadata';
  if (pathname === '/app/fleet/analytics') return 'Fleet Analytics';
  if (pathname.startsWith('/app/fleet/') && pathname.endsWith('/edit')) return 'Edit Vehicle';
  if (pathname.startsWith('/app/fleet/')) return 'Vehicle Detail';
  if (pathname === '/app/drivers/create') return 'Add Simulated Driver';
  if (pathname === '/app/drivers/availability') return 'Driver Availability';
  if (pathname === '/app/drivers/check-ins') return 'Driver Voice Check-ins';
  if (pathname === '/app/drivers/documents') return 'Driver Document Metadata';
  if (pathname.startsWith('/app/drivers/') && pathname.endsWith('/edit')) return 'Edit Driver';
  if (pathname.startsWith('/app/drivers/')) return 'Driver Detail';
  if (pathname === '/app/shipments/create') return 'Create Simulated Shipment';
  if (pathname === '/app/shipments/import') return 'Bulk Shipment Import';
  if (pathname === '/app/shipments/analytics') return 'Shipment Analytics';
  if (pathname.startsWith('/app/shipments/') && pathname.endsWith('/edit')) return 'Edit Shipment';
  if (pathname.startsWith('/app/shipments/') && pathname.endsWith('/timeline')) {
    return 'Shipment Timeline';
  }
  if (pathname.startsWith('/app/shipments/') && pathname.endsWith('/delivery')) {
    return 'Delivery Confirmation';
  }
  if (pathname.startsWith('/app/shipments/')) return 'Shipment Detail';
  if (pathname === '/app/trips/create') return 'Create Simulated Trip';
  if (pathname.startsWith('/app/trips/') && pathname.endsWith('/edit')) return 'Edit Trip';
  if (pathname.startsWith('/app/trips/')) return 'Trip Detail';
  if (pathname.startsWith('/app/customers/')) return 'Customer Profile';
  if (pathname.startsWith('/app/warehouses/')) return 'Facility Detail';
  if (pathname === '/app/tracking/routes') return 'Route Intelligence';
  if (pathname === '/app/tracking/geofences/create') return 'Create Geofence';
  if (pathname === '/app/tracking/geofences') return 'Geofence Management';
  if (pathname.startsWith('/app/tracking/geofences/')) return 'Geofence Detail & Events';
  if (pathname === '/app/tracking/history') return 'Vehicle Location History';
  if (pathname.startsWith('/app/tracking/playback/')) return 'Trip Playback';
  if (pathname === '/app/tracking/alerts') return 'Location Alerts';
  if (pathname === '/app/tracking/warehouses') return 'Warehouse Location Intelligence';
  if (pathname === '/app/tracking/analytics') return 'Tracking Analytics';
  if (pathname.startsWith('/app/tracking/vehicles/')) return 'Vehicle Live Tracker';
  return 'Workspace';
}
