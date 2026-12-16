export type OperationalRegion =
  | 'All Regions'
  | 'Karnataka & South'
  | 'Tamil Nadu'
  | 'Telangana & Deccan'
  | 'Kerala';

export type WorkspaceRegion = Exclude<OperationalRegion, 'All Regions'>;

// Control Tower map statuses (preserved for dashboard compatibility)
export type VehicleStatus =
  | 'In transit'
  | 'Idle'
  | 'Delayed'
  | 'Breakdown'
  | 'At warehouse'
  | 'Delivery completed';

export interface MapHubNode {
  id: string;
  name: string;
  state: string;
  region: WorkspaceRegion;
  x: number;
  y: number;
}

export interface MapCorridorRoute {
  id: string;
  fromHubId: string;
  toHubId: string;
  corridorName: string;
}

export interface ControlTowerVehicle {
  id: string;
  workspaceId: string;
  registrationNumber: string;
  driverName: string;
  shipmentId: string;
  currentLocation: string;
  destination: string;
  region: WorkspaceRegion;
  status: VehicleStatus;
  estimatedArrival: string;
  lastUpdate: string;
  x: number;
  y: number;
  speedKmph: number;
  vehicleClass: string;
}

// Fleet Registry domain types (Task 11)
export type VehicleType =
  | 'Mini truck'
  | 'Light commercial vehicle'
  | 'Heavy truck'
  | 'Trailer'
  | 'Container truck'
  | 'Refrigerated vehicle'
  | 'Delivery van'
  | 'Other';

export type FleetVehicleStatus =
  | 'Available'
  | 'Assigned'
  | 'In transit'
  | 'Idle'
  | 'At warehouse'
  | 'Under maintenance'
  | 'Breakdown reported'
  | 'Inactive';

export type VehicleOwnershipType = 'Company-owned' | 'Leased' | 'Third-party';

export type FuelType = 'Diesel' | 'CNG' | 'Electric' | 'Hybrid' | 'Petrol';

export type CapacityUnit = 'Tons' | 'Kg' | 'CBM';

export type RequiredLicenseCategory = 'HMV' | 'LMV' | 'Reefer-Certified' | 'Hazmat-Trailer';

export type DocumentStatus = 'Valid' | 'Expiring soon' | 'Expired' | 'Missing' | 'Pending review';

export type DocumentVerificationStatus = 'Verified Preview' | 'Pending Review' | 'Needs Update';

export type VehicleDocumentCategory =
  | 'Registration certificate'
  | 'Insurance'
  | 'Fitness certificate'
  | 'Permit'
  | 'Pollution certificate';

export interface Depot {
  id: string;
  workspaceId: string;
  name: string;
  city: string;
  region: WorkspaceRegion;
  code: string;
}

export interface VehicleDocument {
  id: string;
  workspaceId: string;
  entityKind: 'vehicle';
  vehicleId: string;
  vehicleReg: string;
  documentType: VehicleDocumentCategory;
  issueDate: string;
  expiryDate: string;
  status: DocumentStatus;
  verificationStatus: DocumentVerificationStatus;
  reminderDaysBefore: number;
  filePreviewName?: string;
}

export interface Vehicle {
  id: string;
  workspaceId: string;
  registrationNumber: string;
  displayName: string;
  manufacturer: string;
  model: string;
  manufacturingYear: number;
  vehicleType: VehicleType;
  fuelType: FuelType;
  loadCapacity: number;
  capacityUnit: CapacityUnit;
  odometerKm: number;
  ownershipType: VehicleOwnershipType;
  region: WorkspaceRegion;
  homeDepot: string;
  requiredLicenseCategory: RequiredLicenseCategory;
  status: FleetVehicleStatus;
  currentLocation: string;
  assignedDriverId: string | null;
  currentShipmentId: string | null;
  nextServiceDate: string;
  registrationExpiry: string;
  insuranceExpiry: string;
  fitnessExpiry: string;
  permitExpiry: string;
  pollutionExpiry: string;
  notes?: string;
  archived: boolean;
  updatedAt: string;
}

export interface FleetActivityEvent {
  id: string;
  workspaceId: string;
  entityType: 'vehicle' | 'driver' | 'assignment' | 'maintenance' | 'document' | 'check-in';
  entityId: string;
  title: string;
  description: string;
  actor: string;
  timestamp: string;
}
