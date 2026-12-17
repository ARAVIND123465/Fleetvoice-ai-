export type LocationAlertCategory =
  | 'Route deviation'
  | 'Extended vehicle stop'
  | 'Warehouse waiting threshold exceeded'
  | 'Missed planned stop'
  | 'Delayed arrival'
  | 'Vehicle location unavailable'
  | 'Stale location update'
  | 'Geofence entry'
  | 'Geofence exit'
  | 'Reported breakdown';

export type LocationAlertSeverity = 'Critical' | 'High' | 'Medium' | 'Low' | 'Informational';

export type LocationAlertStatus =
  'New' | 'Acknowledged' | 'Under review' | 'Escalated' | 'Resolved' | 'Dismissed';

export interface LocationAlert {
  id: string;
  workspaceId: string;
  category: LocationAlertCategory;
  vehicleId: string;
  vehicleReg: string;
  driverName: string;
  shipmentId: string | null;
  locationLabel: string;
  timestamp: string;
  severity: LocationAlertSeverity;
  status: LocationAlertStatus;
  reason: string;
  suggestedNextAction: string;
  assignedOperator: string;
  incidentRef: string | null;
}
