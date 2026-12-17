import { create } from 'zustand';
import { INITIAL_VEHICLE_ASSIGNMENTS } from '@/data/assignments.mock';
import type { VehicleAssignment } from '@/types/assignment.types';
import type { WorkspaceRegion } from '@/types/fleet.types';
import { validateVehicleAssignment } from '@/services/mockAssignment.service';
import { REFERENCE_TODAY_ISO } from '@/services/mockFleet.service';
import { useDriversStore } from './drivers.store';
import { useFleetStore } from './fleet.store';

function cloneAssignments(): VehicleAssignment[] {
  return INITIAL_VEHICLE_ASSIGNMENTS.map((a) => ({ ...a }));
}

export interface AssignmentsStoreState {
  assignments: VehicleAssignment[];

  createAssignment: (params: {
    workspaceId: string;
    vehicleId: string;
    driverId: string;
    startDate: string;
    expectedEndDate: string;
    region: WorkspaceRegion;
    notes?: string;
    actor: string;
    confirmReplaceConflict?: boolean;
  }) => { ok: boolean; error?: string; assignment?: VehicleAssignment };

  endAssignment: (assignmentId: string, actor: string) => void;
  resetAssignmentsStore: () => void;
}

export const useAssignmentsStore = create<AssignmentsStoreState>((set, get) => ({
  assignments: cloneAssignments(),

  createAssignment: (params) => {
    const fleetState = useFleetStore.getState();
    const driverState = useDriversStore.getState();

    const vehicle = fleetState.vehicles.find((v) => v.id === params.vehicleId);
    const driver = driverState.drivers.find((d) => d.id === params.driverId);

    if (!vehicle || !driver) {
      return { ok: false, error: 'Selected vehicle or driver was not found.' };
    }

    const validation = validateVehicleAssignment({
      vehicle,
      driver,
      assignments: get().assignments,
      vehicleDocuments: fleetState.documents,
      driverDocuments: driverState.documents,
    });

    if (validation.hasBlockingIssues) {
      return { ok: false, error: validation.issues.map((i) => i.message).join(' ') };
    }

    if (validation.requiresReplaceConfirmation && !params.confirmReplaceConflict) {
      return {
        ok: false,
        error:
          'Operator confirmation is required to replace existing vehicle or driver assignment.',
      };
    }

    const activeConflicts = get().assignments.filter(
      (a) => a.status === 'Active' && (a.vehicleId === vehicle.id || a.driverId === driver.id),
    );

    // Release previously linked vehicles/drivers cleanly to avoid double booking
    activeConflicts.forEach((conflict) => {
      if (conflict.vehicleId !== vehicle.id) {
        fleetState.syncVehicleAssignmentRef(conflict.vehicleId, null, 'Available');
      }
      if (conflict.driverId !== driver.id) {
        driverState.syncDriverAssignmentRef(conflict.driverId, null, 'Available');
      }
    });

    const newAssignment: VehicleAssignment = {
      id: `ASN-${Math.floor(400 + Math.random() * 590)}`,
      workspaceId: params.workspaceId,
      vehicleId: vehicle.id,
      vehicleReg: vehicle.registrationNumber,
      driverId: driver.id,
      driverName: driver.fullName,
      region: params.region,
      startDate: params.startDate,
      expectedEndDate: params.expectedEndDate,
      status: 'Active',
      notes: params.notes?.trim() || undefined,
      createdBy: params.actor,
      createdAt: REFERENCE_TODAY_ISO,
    };

    fleetState.syncVehicleAssignmentRef(vehicle.id, driver.id, 'Assigned');
    driverState.syncDriverAssignmentRef(driver.id, vehicle.id, 'Assigned');

    fleetState.logActivity({
      workspaceId: params.workspaceId,
      entityType: 'assignment',
      entityId: vehicle.id,
      title: `Assigned ${driver.fullName} to ${vehicle.registrationNumber}`,
      description: `${newAssignment.id}: ${params.startDate} to ${params.expectedEndDate} (${params.region}).`,
      actor: params.actor,
      timestamp: 'Just now (Simulated)',
    });

    set((state) => ({
      assignments: [
        newAssignment,
        ...state.assignments.map((a) =>
          activeConflicts.some((c) => c.id === a.id)
            ? { ...a, status: 'Replaced' as const, endedAt: REFERENCE_TODAY_ISO }
            : a,
        ),
      ],
    }));

    return { ok: true, assignment: newAssignment };
  },

  endAssignment: (assignmentId, actor) => {
    const existing = get().assignments.find((a) => a.id === assignmentId);
    if (!existing) return;

    useFleetStore.getState().syncVehicleAssignmentRef(existing.vehicleId, null, 'Available');
    useDriversStore.getState().syncDriverAssignmentRef(existing.driverId, null, 'Available');

    useFleetStore.getState().logActivity({
      workspaceId: existing.workspaceId,
      entityType: 'assignment',
      entityId: existing.vehicleId,
      title: `Ended assignment ${existing.id}`,
      description: `Unpaired ${existing.driverName} and ${existing.vehicleReg}.`,
      actor,
      timestamp: 'Just now (Simulated)',
    });

    set((state) => ({
      assignments: state.assignments.map((a) =>
        a.id === assignmentId ? { ...a, status: 'Completed', endedAt: REFERENCE_TODAY_ISO } : a,
      ),
    }));
  },

  resetAssignmentsStore: () => set({ assignments: cloneAssignments() }),
}));
