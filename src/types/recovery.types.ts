import type { BusinessToolId } from './agentTool.types';

export type RecoveryActionStatus =
  | 'Proposed'
  | 'Awaiting approval'
  | 'Approved'
  | 'Executing'
  | 'Completed'
  | 'Failed'
  | 'Rejected'
  | 'Cancelled';

export type RecoveryRecommendationState = 'Recommended' | 'Alternative' | 'Fallback' | 'Blocked';

export interface RecoveryOption {
  id: string;
  incidentId: string;
  title: string;
  optionType:
    | 'Service provider assistance'
    | 'Depot review'
    | 'Replacement vehicle'
    | 'Cargo transfer'
    | 'Delivery reschedule'
    | 'Customer ETA update'
    | 'Fleet manager escalation';
  description: string;
  requiredResources: string[];
  vehicleAvailabilityNote: string;
  driverAvailabilityNote: string;
  estimatedOperationalImpact: string;
  estimatedCostInr: number | null;
  estimatedDelayMinutes: number;
  dependencies: string[];
  risks: string[];
  requiredApproval: boolean;
  recommendationStatus: RecoveryRecommendationState;
}

export interface RecoveryAction {
  id: string;
  stepOrder: number;
  title: string;
  description: string;
  assignedOperator: string;
  requiredToolId: BusinessToolId | null;
  requiredApprovalId: string | null;
  prerequisiteActionIds: string[];
  status: RecoveryActionStatus;
  executionRecordId: string | null;
  outcomeNote: string;
}

export interface RecoveryPlan {
  id: string;
  workspaceId: string;
  incidentId: string;
  objective: string;
  selectedOptionId: string | null;
  actions: RecoveryAction[];
  assignedOperators: string[];
  requiredToolIds: BusinessToolId[];
  requiredApprovalIds: string[];
  estimatedCompletionTime: string;
  estimatedCostInr: number | null;
  expectedOperationalOutcome: string;
  createdAt: string;
  updatedAt: string;
}
