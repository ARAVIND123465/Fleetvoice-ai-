import type { OperationalRegion } from './fleet.types';

export type IncidentCategory =
  | 'Vehicle breakdown'
  | 'Shipment delay'
  | 'Warehouse waiting'
  | 'Driver unavailable'
  | 'Damaged shipment'
  | 'Failed delivery';

export type IncidentSeverity = 'Critical' | 'High' | 'Medium' | 'Low';

export type IncidentStatus = 'Open' | 'Acknowledged' | 'In Recovery' | 'Resolved';

export interface ControlTowerIncident {
  id: string;
  workspaceId: string;
  category: IncidentCategory;
  vehicleRef: string;
  shipmentRef: string;
  region: Exclude<OperationalRegion, 'All Regions'>;
  assignedOperator: string;
  reportedTime: string;
  reportedMinutesAgo: number;
  resolutionMinutes: number | null;
  severity: IncidentSeverity;
  status: IncidentStatus;
  recommendedNextAction: string;
  summary: string;
}
