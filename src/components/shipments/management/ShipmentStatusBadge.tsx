import type { RegistryShipmentStatus } from '@/types/shipment.types';
import { StatusBadge, type StatusTone } from '@/components/shared/StatusBadge';

const TONE_MAP: Readonly<Record<RegistryShipmentStatus, StatusTone>> = {
  Draft: 'powder',
  Scheduled: 'powder',
  Assigned: 'navy',
  Loading: 'powder',
  'In transit': 'navy',
  Delayed: 'coral',
  'At destination': 'success',
  Unloading: 'navy',
  Delivered: 'success',
  'Delivery failed': 'coral',
  Cancelled: 'coral',
};

interface ShipmentStatusBadgeProps {
  status: RegistryShipmentStatus;
  className?: string;
}

export function ShipmentStatusBadge({ status, className }: ShipmentStatusBadgeProps): JSX.Element {
  return (
    <StatusBadge tone={TONE_MAP[status]} className={className}>
      {status}
    </StatusBadge>
  );
}
