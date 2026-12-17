import type { LucideIcon } from 'lucide-react';
import { VehicleKPICard } from '@/components/fleet/overview/VehicleKPICard';

interface TrackingKPICardProps {
  label: string;
  value: string | number;
  caption: string;
  icon: LucideIcon;
  tone?: 'default' | 'coral' | 'success' | 'navy';
}

export function TrackingKPICard(props: TrackingKPICardProps): JSX.Element {
  return <VehicleKPICard {...props} />;
}
