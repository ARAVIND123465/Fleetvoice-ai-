export interface RingPanelItem {
  id: string;
  title: string;
  subtitle: string;
  iconName: 'alert' | 'clock' | 'phone' | 'refresh' | 'handoff';
}

export const TYPING_TOPICS: ReadonlyArray<string> = [
  'fleet dispatch',
  'delivery delays',
  'driver check-ins',
  'breakdown calls',
];

export const RING_PANELS: ReadonlyArray<RingPanelItem> = [
  { id: 'breakdown', title: 'Breakdown', subtitle: 'Depot notified.', iconName: 'alert' },
  { id: 'delay', title: 'Delay ETA', subtitle: 'Customer updated.', iconName: 'clock' },
  { id: 'checkin', title: 'Check-in', subtitle: 'Driver verified.', iconName: 'phone' },
  { id: 'reschedule', title: 'Reschedule', subtitle: 'Dock slot moved.', iconName: 'refresh' },
  { id: 'handoff', title: 'Approval', subtitle: 'Human escalated.', iconName: 'handoff' },
];

export const HERO_STEP_MESSAGES: ReadonlyArray<string> = [
  'Vehicle KA-01 stopped near Salem on shipment SHP-4812.',
  'Verifying driver status and breakdown details in Tamil…',
  'Salem depot notified and recovery vehicle dispatched.',
  'Revised delivery ETA sent and dispatch system updated.',
];

export const MARQUEE_ITEMS: ReadonlyArray<string> = [
  'Automated driver check-ins',
  'Vehicle breakdown coordination',
  'Shipment delay management',
  'Warehouse communication',
  'Customer delivery updates',
  'Human escalation & approval',
];
