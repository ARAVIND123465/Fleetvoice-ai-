import type { DriverAvailability } from '@/types/driver.types';
import { StatusBadge, type StatusTone } from '@/components/shared/StatusBadge';

const AVAILABILITY_TONES: Readonly<Record<DriverAvailability, StatusTone>> = {
  Available: 'success',
  Assigned: 'navy',
  'On duty': 'navy',
  'Off duty': 'powder',
  'On leave': 'powder',
  Unavailable: 'coral',
  Inactive: 'powder',
};

interface DriverAvailabilityBadgeProps {
  availability: DriverAvailability;
  className?: string;
}

export function DriverAvailabilityBadge({
  availability,
  className,
}: DriverAvailabilityBadgeProps): JSX.Element {
  return (
    <StatusBadge tone={AVAILABILITY_TONES[availability]} className={className}>
      {availability}
    </StatusBadge>
  );
}
