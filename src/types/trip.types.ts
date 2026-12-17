import type { WorkspaceRegion } from './fleet.types';

export type TripStatus =
  | 'Planned'
  | 'Assigned'
  | 'Loading'
  | 'In progress'
  | 'Delayed'
  | 'Interrupted'
  | 'Completed'
  | 'Cancelled';

export type TripStopType =
  'Pickup' | 'Delivery' | 'Warehouse' | 'Depot' | 'Planned rest stop' | 'Transfer point';

export type TripStopStatus =
  'Pending' | 'Arrived' | 'Loading' | 'Unloading' | 'Completed' | 'Skipped' | 'Delayed';

export interface TripStop {
  id: string;
  sequence: number;
  locationName: string;
  stopType: TripStopType;
  estimatedArrival: string;
  status: TripStopStatus;
  loadingStatus: 'Not started' | 'Loading' | 'Unloading' | 'Done';
  skipReason?: string;
}

export interface Trip {
  id: string;
  workspaceId: string;
  tripName: string;
  assignedVehicleId: string | null;
  assignedVehicleReg: string | null;
  assignedDriverId: string | null;
  assignedDriverName: string | null;
  origin: string;
  destination: string;
  region: WorkspaceRegion;
  shipmentIds: string[];
  stops: TripStop[];
  departureTime: string;
  expectedArrival: string;
  status: TripStatus;
  estimatedDistanceKm: number;
  progressPct: number;
  notes?: string;
  activityNotes: string[];
}
