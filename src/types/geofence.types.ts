import type { WorkspaceRegion } from './fleet.types';

export type GeofenceType =
  | 'Warehouse'
  | 'Distribution center'
  | 'Fleet depot'
  | 'Customer delivery location'
  | 'Operational region'
  | 'Restricted operational zone';

export type GeofenceEventType =
  | 'Vehicle entered geofence'
  | 'Vehicle exited geofence'
  | 'Warehouse arrival'
  | 'Warehouse departure'
  | 'Extended waiting time'
  | 'Unexpected location entry'
  | 'Missed planned stop';

export interface Geofence {
  id: string;
  workspaceId: string;
  name: string;
  geofenceType: GeofenceType;
  centerLabel: string;
  centerX: number;
  centerY: number;
  radiusPx: number;
  radiusKm: number;
  region: WorkspaceRegion;
  relatedWarehouseId: string | null;
  enabled: boolean;
  alertOnEntry: boolean;
  alertOnExit: boolean;
  waitingThresholdMin: number;
  archived: boolean;
}

export interface GeofenceEvent {
  id: string;
  workspaceId: string;
  vehicleId: string;
  vehicleReg: string;
  driverId: string | null;
  tripId: string | null;
  shipmentId: string | null;
  geofenceId: string;
  geofenceName: string;
  eventTimestamp: string;
  eventType: GeofenceEventType;
  eventStatus: 'Logged' | 'Waiting threshold active' | 'Resolved';
  operationalAction: string;
}
