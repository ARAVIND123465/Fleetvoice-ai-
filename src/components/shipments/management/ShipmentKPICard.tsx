import type { LucideIcon } from 'lucide-react';
import { VehicleKPICard } from '@/components/fleet/overview/VehicleKPICard';

interface ShipmentKPICardProps {
  label: string;
  value: string | number;
  caption: string;
  icon: LucideIcon;
  tone?: 'default' | 'coral' | 'success' | 'navy';
}

export function ShipmentKPICard(props: ShipmentKPICardProps): JSX.Element {
  return <VehicleKPICard {...props} />;
}
