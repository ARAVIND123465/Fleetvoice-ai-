import type { FleetVehicleStatus } from '@/types/fleet.types';
import { StatusBadge, type StatusTone } from '@/components/shared/StatusBadge';

const STATUS_TONE_MAP: Readonly<Record<FleetVehicleStatus, StatusTone>> = {
  Available: 'success',
  Assigned: 'navy',
  'In transit': 'navy',
  Idle: 'powder',
  'At warehouse': 'powder',
  'Under maintenance': 'coral',
  'Breakdown reported': 'coral',
  Inactive: 'powder',
};

interface VehicleStatusBadgeProps {
  status: FleetVehicleStatus;
  className?: string;
}

export function VehicleStatusBadge({ status, className }: VehicleStatusBadgeProps): JSX.Element {
  return (
    <StatusBadge tone={STATUS_TONE_MAP[status]} className={className}>
      {status}
    </StatusBadge>
  );
}
