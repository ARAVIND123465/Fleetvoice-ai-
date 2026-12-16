export interface WorkflowCardData {
  id: string;
  title: string;
  description: string;
  stepIcons: ReadonlyArray<'clock' | 'phone' | 'message' | 'fuel' | 'check' | 'calendar' | 'truck'>;
}

export const WORKFLOW_CARDS: ReadonlyArray<WorkflowCardData> = [
  {
    id: 'delay-eta',
    title: 'Shipment delay management',
    description:
      'Confirms road delays with the driver, updates the shipment ETA and calls customers with the revised window.',
    stepIcons: ['clock', 'phone', 'message'],
  },
  {
    id: 'driver-checkin',
    title: 'Automated driver check-ins',
    description:
      'Verifies driver location, fuel and rest status on schedule in the driver’s preferred language.',
    stepIcons: ['fuel', 'phone', 'check'],
  },
  {
    id: 'warehouse-reschedule',
    title: 'Warehouse & dock coordination',
    description:
      'Calls receiving warehouses to confirm late arrivals, rebook dock slots and escalate exceptions for approval.',
    stepIcons: ['calendar', 'truck', 'check'],
  },
];
