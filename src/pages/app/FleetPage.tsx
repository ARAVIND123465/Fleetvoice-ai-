import { ModulePreview } from '@/components/shared/ModulePreview';

export default function FleetPage(): JSX.Element {
  return (
    <ModulePreview
      eyebrow="Logistics Operations"
      title="Fleet and Vehicles"
      purpose="Manage your organization fleet registry, vehicle classes, telematics pairing, and breakdown escalation contacts."
      highlights={[
        { label: 'Registry Scope', value: 'Trucks, Trailers & Vans' },
        { label: 'Telemetry Link', value: 'GPS & ELD Ready' },
        { label: 'Maintenance', value: 'Exception History' },
      ]}
      plannedCapabilities={[
        'Maintain vehicle registration IDs, asset categories, regional depots, and ownership status.',
        'Map telematics devices and emergency roadside assistance contacts per vehicle class.',
        'View historical voice check-ins and breakdown incident counts linked to each unit.',
        'Flag vehicles awaiting maintenance release before next dispatch.',
      ]}
    />
  );
}
