import type { OperationalRegion } from './fleet.types';

export type ShipmentStatus =
  'Scheduled' | 'Loading' | 'In transit' | 'Delayed' | 'At destination' | 'Delivered' | 'Cancelled';

export type EtaRiskLevel = 'Low' | 'Moderate' | 'High';

export interface ControlTowerShipment {
  id: string;
  workspaceId: string;
  customer: string;
  origin: string;
  destination: string;
  region: Exclude<OperationalRegion, 'All Regions'>;
  assignedVehicle: string;
  driverName: string;
  status: ShipmentStatus;
  expectedDelivery: string;
  etaRisk: EtaRiskLevel;
  lastUpdate: string;
  cargoType: string;
  slaWindow: string;
}
