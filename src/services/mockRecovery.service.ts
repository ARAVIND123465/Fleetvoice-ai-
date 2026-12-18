import { RECOMMENDED_RECOVERY_OPTION_TEMPLATES } from '@/data/recoveryPlans.mock';
import type { ApprovalRequest } from '@/types/approval.types';
import type { Driver } from '@/types/driver.types';
import type { Vehicle } from '@/types/fleet.types';
import type { Incident } from '@/types/incident.types';
import type { RecoveryAction, RecoveryOption } from '@/types/recovery.types';

export interface ActionExecutionGuardResult {
  canExecute: boolean;
  blockingReason?: string;
}

export function buildDeterministicRecoveryOptions(
  incident: Incident,
  vehicles: ReadonlyArray<Vehicle>,
  drivers: ReadonlyArray<Driver>,
): RecoveryOption[] {
  const wsAvailableVehicles = vehicles.filter(
    (v) =>
      v.workspaceId === incident.workspaceId &&
      !v.archived &&
      v.status === 'Available' &&
      v.id !== incident.vehicleId,
  );
  const regionVehicles = wsAvailableVehicles.filter((v) => v.region === incident.region);
  const candidateVehicle = regionVehicles[0] ?? wsAvailableVehicles[0] ?? null;

  const wsAvailableDrivers = drivers.filter(
    (d) =>
      d.workspaceId === incident.workspaceId &&
      !d.archived &&
      (d.availability === 'Available' || d.availability === 'On duty'),
  );
  const candidateDriver = wsAvailableDrivers[0] ?? null;

  return RECOMMENDED_RECOVERY_OPTION_TEMPLATES.map((tpl) => {
    if (tpl.optionType === 'Replacement vehicle') {
      const hasVehicle = Boolean(candidateVehicle);
      return {
        ...tpl,
        id: `${tpl.id}-${incident.id}`,
        incidentId: incident.id,
        title: candidateVehicle
          ? `Assign Standby Replacement Truck (${candidateVehicle.registrationNumber})`
          : 'Assign Standby Replacement Truck (None Available Locally)',
        vehicleAvailabilityNote: candidateVehicle
          ? `${candidateVehicle.registrationNumber} available at ${candidateVehicle.homeDepot} (Simulated).`
          : 'No unallocated replacement vehicle currently in Available status within workspace.',
        driverAvailabilityNote: candidateDriver
          ? `Driver ${candidateDriver.fullName} (${candidateDriver.preferredLanguage}) ready.`
          : 'No unallocated standby driver currently listed Available.',
        recommendationStatus: hasVehicle ? 'Recommended' : 'Blocked',
      };
    }
    return {
      ...tpl,
      id: `${tpl.id}-${incident.id}`,
      incidentId: incident.id,
    };
  });
}

export function canExecuteRecoveryAction(
  action: RecoveryAction,
  allActions: ReadonlyArray<RecoveryAction>,
  approvals: ReadonlyArray<ApprovalRequest>,
): ActionExecutionGuardResult {
  if (
    action.status === 'Completed' ||
    action.status === 'Cancelled' ||
    action.status === 'Rejected'
  ) {
    return {
      canExecute: false,
      blockingReason: `Action is already ${action.status}.`,
    };
  }

  for (const prereqId of action.prerequisiteActionIds) {
    const prereq = allActions.find((a) => a.id === prereqId);
    if (!prereq || prereq.status !== 'Completed') {
      return {
        canExecute: false,
        blockingReason: `Blocked: prerequisite step "${prereq?.title ?? prereqId}" must complete first.`,
      };
    }
  }

  if (action.requiredApprovalId) {
    const approval = approvals.find((ap) => ap.id === action.requiredApprovalId);
    if (!approval) {
      return {
        canExecute: false,
        blockingReason: `Blocked: linked approval record ${action.requiredApprovalId} was not found.`,
      };
    }
    if (approval.status !== 'Approved') {
      return {
        canExecute: false,
        blockingReason: `Blocked: human approval ${approval.id} is "${approval.status}" (must be Approved before execution).`,
      };
    }
  }

  return { canExecute: true };
}
