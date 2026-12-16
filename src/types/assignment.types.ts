import type { WorkspaceRegion } from './fleet.types';

export type AssignmentStatus = 'Active' | 'Scheduled' | 'Completed' | 'Replaced' | 'Cancelled';

export interface VehicleAssignment {
  id: string;
  workspaceId: string;
  vehicleId: string;
  vehicleReg: string;
  driverId: string;
  driverName: string;
  region: WorkspaceRegion;
  startDate: string;
  expectedEndDate: string;
  status: AssignmentStatus;
  notes?: string;
  createdBy: string;
  createdAt: string;
  endedAt?: string;
}

export interface AssignmentValidationIssue {
  code:
    | 'VEHICLE_UNAVAILABLE'
    | 'VEHICLE_MAINTENANCE'
    | 'DRIVER_UNAVAILABLE'
    | 'LICENSE_MISMATCH'
    | 'EXPIRED_DOCUMENTS'
    | 'EXISTING_ASSIGNMENT_CONFLICT'
    | 'ACTIVE_SHIPMENT_CONFLICT';
  severity: 'blocking' | 'overrideable';
  message: string;
}

export interface AssignmentValidationResult {
  canProceedWithoutConfirmation: boolean;
  hasBlockingIssues: boolean;
  requiresReplaceConfirmation: boolean;
  issues: AssignmentValidationIssue[];
}
