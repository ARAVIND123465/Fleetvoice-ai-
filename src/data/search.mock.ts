export type SearchResultCategory =
  'Navigation' | 'Vehicles' | 'Drivers' | 'Shipments' | 'Incidents' | 'Voice Agents' | 'Settings';

export interface SearchEntityItem {
  id: string;
  workspaceId: string | 'all';
  category: Exclude<SearchResultCategory, 'Navigation'>;
  title: string;
  subtitle: string;
  to: string;
}

export const MOCK_SEARCH_ENTITIES: ReadonlyArray<SearchEntityItem> = [
  // Vehicles
  {
    id: 'veh-ka01',
    workspaceId: 'ws-primary',
    category: 'Vehicles',
    title: 'KA-01 · Heavy Truck',
    subtitle: 'NH-44 Salem corridor · Breakdown status',
    to: '/app/fleet',
  },
  {
    id: 'veh-tn09',
    workspaceId: 'ws-primary',
    category: 'Vehicles',
    title: 'TN-09 · Heavy Truck',
    subtitle: 'Chennai → Hosur · +35 min toll delay',
    to: '/app/fleet',
  },
  {
    id: 'veh-mh12',
    workspaceId: 'ws-west-freight',
    category: 'Vehicles',
    title: 'MH-12 · Trailer',
    subtitle: 'Pune → Nashik · Gate B bay reassignment',
    to: '/app/fleet',
  },
  // Drivers
  {
    id: 'drv-arjun',
    workspaceId: 'ws-primary',
    category: 'Drivers',
    title: 'Arjun Selvam · Tamil',
    subtitle: 'Assigned to KA-01 · Verified on SHP-4812',
    to: '/app/drivers',
  },
  {
    id: 'drv-ravi',
    workspaceId: 'ws-primary',
    category: 'Drivers',
    title: 'Ravi Kumar · Kannada',
    subtitle: 'Assigned to KA-05 · Mysuru → Bengaluru',
    to: '/app/drivers',
  },
  {
    id: 'drv-sanjay',
    workspaceId: 'ws-west-freight',
    category: 'Drivers',
    title: 'Sanjay Patil · Hindi',
    subtitle: 'Assigned to MH-12 · Nashik hub',
    to: '/app/drivers',
  },
  // Shipments
  {
    id: 'shp-4812',
    workspaceId: 'ws-primary',
    category: 'Shipments',
    title: 'SHP-4812 · Bengaluru → Coimbatore',
    subtitle: 'Auto components · Recovery pending approval',
    to: '/app/shipments',
  },
  {
    id: 'shp-4835',
    workspaceId: 'ws-primary',
    category: 'Shipments',
    title: 'SHP-4835 · Chennai → Hosur',
    subtitle: 'Industrial packaging · Revised ETA 17:30 IST',
    to: '/app/shipments',
  },
  {
    id: 'shp-4841',
    workspaceId: 'ws-west-freight',
    category: 'Shipments',
    title: 'SHP-4841 · Pune → Nashik',
    subtitle: 'Retail replenishment · Bay 4 assigned',
    to: '/app/shipments',
  },
  // Incidents
  {
    id: 'inc-402',
    workspaceId: 'ws-primary',
    category: 'Incidents',
    title: 'Incident #SIM-402 · Engine overheating',
    subtitle: 'KA-01 near Salem · Salem depot alerted',
    to: '/app/incidents',
  },
  {
    id: 'inc-415',
    workspaceId: 'ws-west-freight',
    category: 'Incidents',
    title: 'Incident #SIM-415 · Gate detention',
    subtitle: 'MH-12 at Nashik Gate B · Resolved',
    to: '/app/incidents',
  },
  // Voice Agents
  {
    id: 'va-breakdown',
    workspaceId: 'all',
    category: 'Voice Agents',
    title: 'Breakdown Triage Agent (Multilingual)',
    subtitle: 'Inbound & outbound driver verification + depot alert',
    to: '/app/voice-agents',
  },
  {
    id: 'va-eta',
    workspaceId: 'all',
    category: 'Voice Agents',
    title: 'Customer ETA Notification Agent',
    subtitle: 'Proactive arrival window confirmation calls',
    to: '/app/voice-agents',
  },
  // Settings
  {
    id: 'set-hours',
    workspaceId: 'all',
    category: 'Settings',
    title: 'Operating Hours & Escalation Thresholds',
    subtitle: 'Workspace approval and call recording consent rules',
    to: '/app/settings',
  },
  {
    id: 'set-profile',
    workspaceId: 'all',
    category: 'Settings',
    title: 'My Profile & Display Preferences',
    subtitle: 'Simulated user role, language and alert preferences',
    to: '/app/profile',
  },
];
