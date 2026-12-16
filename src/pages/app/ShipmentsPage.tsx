import { ModulePreview } from '@/components/shared/ModulePreview';

export default function ShipmentsPage(): JSX.Element {
  return (
    <ModulePreview
      eyebrow="Logistics Operations"
      title="Shipments"
      purpose="Track active freight legs, warehouse dock appointments, promised customer ETAs, and voice-triggered delay notifications."
      highlights={[
        { label: 'ETA Sync', value: 'TMS & Customer Alerts' },
        { label: 'Dock Slots', value: 'Warehouse Check-Ins' },
        { label: 'SLA Monitoring', value: 'Delay Thresholds' },
      ]}
      plannedCapabilities={[
        'Monitor corridor milestones, pickup windows, and promised delivery commitments.',
        'Trigger proactive customer ETA calls automatically when transit delays cross SLA rules.',
        'Coordinate dock readiness with warehouse receivers before truck arrival.',
        'Attach verified proof-of-delivery voice confirmations to shipment records.',
      ]}
    />
  );
}
