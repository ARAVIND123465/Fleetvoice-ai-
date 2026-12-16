export type MaintenanceCategory =
  | 'Preventive service'
  | 'General inspection'
  | 'Engine service'
  | 'Tyre replacement'
  | 'Brake inspection'
  | 'Breakdown repair'
  | 'Other';

export type MaintenanceStatus = 'Scheduled' | 'In progress' | 'Completed' | 'Cancelled' | 'Overdue';

export interface MaintenanceRecord {
  id: string;
  workspaceId: string;
  vehicleId: string;
  vehicleReg: string;
  category: MaintenanceCategory;
  scheduledDate: string;
  completionDate?: string;
  odometerKm: number;
  serviceProvider: string;
  estimatedCostInr: number;
  finalCostInr?: number;
  status: MaintenanceStatus;
  description: string;
  relatedIncidentId?: string;
  operatorRoadworthyReviewed: boolean;
  reviewedBy?: string;
}
