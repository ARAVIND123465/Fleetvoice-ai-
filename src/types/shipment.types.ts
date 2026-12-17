import type { OperationalRegion, WorkspaceRegion } from './fleet.types';

// Preserved Control Tower types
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

// Task 12 Shipment Registry Domain Models
export type RegistryShipmentStatus =
  | 'Draft'
  | 'Scheduled'
  | 'Assigned'
  | 'Loading'
  | 'In transit'
  | 'Delayed'
  | 'At destination'
  | 'Unloading'
  | 'Delivered'
  | 'Delivery failed'
  | 'Cancelled';

export type ShipmentCategory =
  | 'General freight'
  | 'E-commerce'
  | 'Refrigerated cargo'
  | 'Retail distribution'
  | 'Industrial goods'
  | 'Express delivery'
  | 'Other';

export type WeightUnit = 'kg' | 'tons';

export type ShipmentPriority = 'Standard' | 'Priority' | 'Urgent';

export type EtaRiskStatus = 'On track' | 'At risk' | 'Delayed' | 'Unknown';

export type DelayReason =
  | 'Vehicle breakdown'
  | 'Traffic delay'
  | 'Warehouse waiting'
  | 'Loading delay'
  | 'Weather disruption'
  | 'Driver unavailable'
  | 'Customer unavailable'
  | 'Other';

export type ShipmentEventSource =
  | 'Manual operator update'
  | 'Simulated voice agent'
  | 'Simulated GPS update'
  | 'Simulated workflow'
  | 'System event';

export interface CargoDetails {
  description: string;
  packageCount: number;
  weightValue: number;
  weightUnit: WeightUnit;
  volumeCbm: number;
  specialHandling?: string;
  temperatureRequirement?: string;
}

export interface ETAEstimate {
  originalPlannedEta: string;
  currentEstimatedEta: string;
  delayDurationMinutes: number;
  lastEtaUpdate: string;
  delayReason?: DelayReason;
  riskLevel: EtaRiskStatus;
  relatedIncidentId?: string | null;
  proposedRecoveryAction?: string;
}

export interface ShipmentEvent {
  id: string;
  workspaceId: string;
  shipmentId: string;
  eventType: string;
  timestamp: string;
  source: ShipmentEventSource;
  relatedEntity: string;
  description: string;
  actor: string;
  previousStatus?: RegistryShipmentStatus;
  updatedStatus?: RegistryShipmentStatus;
  isProposedOnly?: boolean;
}

export interface Shipment {
  id: string;
  workspaceId: string;
  referenceNumber: string;
  customerId: string;
  customerName: string;
  category: ShipmentCategory;
  cargo: CargoDetails;
  pickupWarehouseId: string;
  origin: string;
  destination: string;
  region: WorkspaceRegion;
  pickupDate: string;
  pickupTime: string;
  expectedDeliveryDate: string;
  expectedDeliveryTime: string;
  priority: ShipmentPriority;
  assignedVehicleId: string | null;
  assignedVehicleReg: string | null;
  assignedDriverId: string | null;
  assignedDriverName: string | null;
  tripId: string | null;
  status: RegistryShipmentStatus;
  eta: ETAEstimate;
  notes?: string;
  relatedIncidentIds: string[];
  relatedConversationIds: string[];
  pendingApprovalCount: number;
  lastUpdatedAt: string;
}

export interface ShipmentImportRowValidation {
  rowIndex: number;
  shipmentId: string;
  customerName: string;
  origin: string;
  destination: string;
  cargoDescription: string;
  packageCount: number;
  weightKg: number;
  pickupDate: string;
  expectedDeliveryDate: string;
  priority: ShipmentPriority;
  valid: boolean;
  isDuplicate: boolean;
  errors: string[];
}

export interface ShipmentImportResult {
  fileName: string;
  totalRows: number;
  validRows: number;
  duplicateRows: number;
  errorRows: number;
  importedCount: number;
  rows: ShipmentImportRowValidation[];
}
