import { create } from 'zustand';
import {
  INITIAL_FLEET_ACTIVITY,
  INITIAL_FLEET_VEHICLES,
  INITIAL_VEHICLE_DOCUMENTS,
} from '@/data/fleet.mock';
import { INITIAL_MAINTENANCE_RECORDS } from '@/data/maintenance.mock';
import type {
  FleetActivityEvent,
  FleetVehicleStatus,
  Vehicle,
  VehicleDocument,
} from '@/types/fleet.types';
import type { MaintenanceRecord } from '@/types/maintenance.types';
import type { VehicleFormValues } from '@/schemas/vehicle.schema';
import type { MaintenanceFormValues } from '@/schemas/assignment.schema';
import { calculateDocumentStatus, REFERENCE_TODAY_ISO } from '@/services/mockFleet.service';

/**
 * NOTE: Stores ONLY simulated demonstration vehicle, maintenance, and document metadata.
 * Stores no real GPS coordinates, telematics credentials, or binary legal files.
 */
function cloneVehicles(): Vehicle[] {
  return INITIAL_FLEET_VEHICLES.map((v) => ({ ...v }));
}

function cloneVehicleDocs(): VehicleDocument[] {
  return INITIAL_VEHICLE_DOCUMENTS.map((d) => ({ ...d }));
}

function cloneMaintenance(): MaintenanceRecord[] {
  return INITIAL_MAINTENANCE_RECORDS.map((m) => ({ ...m }));
}

function cloneActivity(): FleetActivityEvent[] {
  return INITIAL_FLEET_ACTIVITY.map((a) => ({ ...a }));
}

export interface FleetStoreState {
  vehicles: Vehicle[];
  documents: VehicleDocument[];
  maintenance: MaintenanceRecord[];
  activity: FleetActivityEvent[];
  reminderDaysPreference: number;

  addVehicle: (workspaceId: string, values: VehicleFormValues, actor: string) => Vehicle;
  updateVehicle: (vehicleId: string, values: VehicleFormValues, actor: string) => void;
  archiveVehicle: (vehicleId: string, actor: string) => { ok: boolean; error?: string };
  setVehicleStatus: (vehicleId: string, status: FleetVehicleStatus, actor: string) => void;
  syncVehicleAssignmentRef: (
    vehicleId: string,
    driverId: string | null,
    nextStatus?: FleetVehicleStatus,
  ) => void;
  syncVehicleShipmentRef: (
    vehicleId: string,
    shipmentId: string | null,
    nextStatus?: FleetVehicleStatus,
  ) => void;

  addMaintenanceRecord: (
    workspaceId: string,
    values: MaintenanceFormValues,
    actor: string,
  ) => MaintenanceRecord;
  updateMaintenanceRecord: (
    recordId: string,
    values: Partial<MaintenanceFormValues>,
    actor: string,
  ) => void;
  completeMaintenanceWithReview: (params: {
    recordId: string;
    finalCostInr?: number;
    actor: string;
    markRoadworthyNow?: boolean;
  }) => void;
  approveVehicleRoadworthy: (recordId: string, actor: string) => void;

  updateVehicleDocumentMetadata: (
    docId: string,
    updates: { expiryDate: string; filePreviewName?: string; reminderDaysBefore?: number },
    actor: string,
  ) => void;
  setReminderDaysPreference: (days: number) => void;
  logActivity: (event: Omit<FleetActivityEvent, 'id'>) => void;
  resetFleetStore: () => void;
}

export const useFleetStore = create<FleetStoreState>((set, get) => ({
  vehicles: cloneVehicles(),
  documents: cloneVehicleDocs(),
  maintenance: cloneMaintenance(),
  activity: cloneActivity(),
  reminderDaysPreference: 30,

  addVehicle: (workspaceId, values, actor) => {
    const cleanReg = values.registrationNumber.trim().toUpperCase();
    const id = `veh-${Date.now()}`;
    const newVehicle: Vehicle = {
      id,
      workspaceId,
      registrationNumber: cleanReg,
      displayName: values.displayName.trim(),
      manufacturer: values.manufacturer.trim(),
      model: values.model.trim(),
      manufacturingYear: values.manufacturingYear,
      vehicleType: values.vehicleType,
      fuelType: values.fuelType,
      loadCapacity: values.loadCapacity,
      capacityUnit: values.capacityUnit,
      odometerKm: values.odometerKm,
      ownershipType: values.ownershipType,
      region: values.region,
      homeDepot: values.homeDepot.trim(),
      requiredLicenseCategory: values.requiredLicenseCategory,
      status: 'Available',
      currentLocation: values.homeDepot.trim(),
      assignedDriverId: null,
      currentShipmentId: null,
      nextServiceDate: '2027-03-01',
      registrationExpiry: values.registrationExpiry,
      insuranceExpiry: values.insuranceExpiry,
      fitnessExpiry: values.fitnessExpiry,
      permitExpiry: values.permitExpiry,
      pollutionExpiry: values.pollutionExpiry,
      notes: values.notes?.trim() || undefined,
      archived: false,
      updatedAt: 'Just now (Simulated)',
    };

    const docEntries: Array<{
      suffix: string;
      type: VehicleDocument['documentType'];
      expiry: string;
    }> = [
      { suffix: 'rc', type: 'Registration certificate', expiry: values.registrationExpiry },
      { suffix: 'ins', type: 'Insurance', expiry: values.insuranceExpiry },
      { suffix: 'fit', type: 'Fitness certificate', expiry: values.fitnessExpiry },
      { suffix: 'prm', type: 'Permit', expiry: values.permitExpiry },
      { suffix: 'puc', type: 'Pollution certificate', expiry: values.pollutionExpiry },
    ];

    const createdDocs: VehicleDocument[] = docEntries.map((d) => {
      const status = calculateDocumentStatus(d.expiry);
      return {
        id: `vdoc-${id}-${d.suffix}`,
        workspaceId,
        entityKind: 'vehicle',
        vehicleId: id,
        vehicleReg: cleanReg,
        documentType: d.type,
        issueDate: REFERENCE_TODAY_ISO,
        expiryDate: d.expiry,
        status,
        verificationStatus: status === 'Expired' ? 'Needs Update' : 'Verified Preview',
        reminderDaysBefore: get().reminderDaysPreference,
      };
    });

    set((state) => ({
      vehicles: [newVehicle, ...state.vehicles],
      documents: [...createdDocs, ...state.documents],
      activity: [
        {
          id: `fa-${Date.now()}`,
          workspaceId,
          entityType: 'vehicle',
          entityId: id,
          title: `Vehicle ${cleanReg} added to registry`,
          description: `${values.displayName} (${values.vehicleType}, ${values.loadCapacity} ${values.capacityUnit}) registered at ${values.homeDepot}.`,
          actor,
          timestamp: 'Just now (Simulated)',
        },
        ...state.activity,
      ],
    }));
    return newVehicle;
  },

  updateVehicle: (vehicleId, values, actor) => {
    const cleanReg = values.registrationNumber.trim().toUpperCase();
    set((state) => {
      const existing = state.vehicles.find((v) => v.id === vehicleId);
      if (!existing) return state;

      const updatedVehicles = state.vehicles.map((v) =>
        v.id === vehicleId
          ? {
              ...v,
              registrationNumber: cleanReg,
              displayName: values.displayName.trim(),
              manufacturer: values.manufacturer.trim(),
              model: values.model.trim(),
              manufacturingYear: values.manufacturingYear,
              vehicleType: values.vehicleType,
              fuelType: values.fuelType,
              loadCapacity: values.loadCapacity,
              capacityUnit: values.capacityUnit,
              odometerKm: values.odometerKm,
              ownershipType: values.ownershipType,
              region: values.region,
              homeDepot: values.homeDepot.trim(),
              requiredLicenseCategory: values.requiredLicenseCategory,
              registrationExpiry: values.registrationExpiry,
              insuranceExpiry: values.insuranceExpiry,
              fitnessExpiry: values.fitnessExpiry,
              permitExpiry: values.permitExpiry,
              pollutionExpiry: values.pollutionExpiry,
              notes: values.notes?.trim() || undefined,
              updatedAt: 'Just now (Simulated)',
            }
          : v,
      );

      const expiryByType: Record<VehicleDocument['documentType'], string> = {
        'Registration certificate': values.registrationExpiry,
        Insurance: values.insuranceExpiry,
        'Fitness certificate': values.fitnessExpiry,
        Permit: values.permitExpiry,
        'Pollution certificate': values.pollutionExpiry,
      };

      const updatedDocs = state.documents.map((doc) => {
        if (doc.vehicleId !== vehicleId) return doc;
        const expiry = expiryByType[doc.documentType] ?? doc.expiryDate;
        const status = calculateDocumentStatus(expiry);
        return {
          ...doc,
          vehicleReg: cleanReg,
          expiryDate: expiry,
          status,
          verificationStatus:
            status === 'Expired' ? ('Needs Update' as const) : ('Verified Preview' as const),
        };
      });

      return {
        vehicles: updatedVehicles,
        documents: updatedDocs,
        activity: [
          {
            id: `fa-${Date.now()}`,
            workspaceId: existing.workspaceId,
            entityType: 'vehicle',
            entityId: vehicleId,
            title: `Vehicle ${cleanReg} profile updated`,
            description: `Updated vehicle specifications, depot (${values.homeDepot}), and document expiry dates.`,
            actor,
            timestamp: 'Just now (Simulated)',
          },
          ...state.activity,
        ],
      };
    });
  },

  archiveVehicle: (vehicleId, actor) => {
    const vehicle = get().vehicles.find((v) => v.id === vehicleId);
    if (!vehicle) return { ok: false, error: 'Vehicle not found.' };
    if (vehicle.currentShipmentId) {
      return {
        ok: false,
        error: `Resolve active shipment ${vehicle.currentShipmentId} before archiving ${vehicle.registrationNumber}.`,
      };
    }
    if (vehicle.assignedDriverId) {
      return {
        ok: false,
        error: `End the active driver assignment before archiving ${vehicle.registrationNumber}.`,
      };
    }

    set((state) => ({
      vehicles: state.vehicles.map((v) =>
        v.id === vehicleId
          ? { ...v, archived: true, status: 'Inactive', updatedAt: 'Archived (Simulated)' }
          : v,
      ),
      activity: [
        {
          id: `fa-${Date.now()}`,
          workspaceId: vehicle.workspaceId,
          entityType: 'vehicle',
          entityId: vehicleId,
          title: `Vehicle ${vehicle.registrationNumber} archived`,
          description: 'Marked inactive and excluded from future simulated dispatch.',
          actor,
          timestamp: 'Just now (Simulated)',
        },
        ...state.activity,
      ],
    }));
    return { ok: true };
  },

  setVehicleStatus: (vehicleId, status, actor) => {
    set((state) => {
      const target = state.vehicles.find((v) => v.id === vehicleId);
      if (!target) return state;
      return {
        vehicles: state.vehicles.map((v) =>
          v.id === vehicleId ? { ...v, status, updatedAt: 'Just now (Simulated)' } : v,
        ),
        activity: [
          {
            id: `fa-${Date.now()}`,
            workspaceId: target.workspaceId,
            entityType: 'vehicle',
            entityId: vehicleId,
            title: `${target.registrationNumber} marked ${status}`,
            description: `Simulated vehicle status changed from ${target.status} to ${status}.`,
            actor,
            timestamp: 'Just now (Simulated)',
          },
          ...state.activity,
        ],
      };
    });
  },

  syncVehicleAssignmentRef: (vehicleId, driverId, nextStatus) => {
    set((state) => ({
      vehicles: state.vehicles.map((v) =>
        v.id === vehicleId
          ? {
              ...v,
              assignedDriverId: driverId,
              status: nextStatus ?? (driverId ? 'Assigned' : 'Available'),
              updatedAt: 'Just now (Simulated)',
            }
          : v,
      ),
    }));
  },

  syncVehicleShipmentRef: (vehicleId, shipmentId, nextStatus) => {
    set((state) => ({
      vehicles: state.vehicles.map((v) =>
        v.id === vehicleId
          ? {
              ...v,
              currentShipmentId: shipmentId,
              status: nextStatus ?? v.status,
              updatedAt: 'Just now (Simulated)',
            }
          : v,
      ),
    }));
  },

  addMaintenanceRecord: (workspaceId, values, actor) => {
    const vehicle = get().vehicles.find((v) => v.id === values.vehicleId);
    const id = `MNT-${Math.floor(210 + Math.random() * 780)}`;
    const record: MaintenanceRecord = {
      id,
      workspaceId,
      vehicleId: values.vehicleId,
      vehicleReg: vehicle?.registrationNumber ?? values.vehicleId,
      category: values.category,
      scheduledDate: values.scheduledDate,
      odometerKm: values.odometerKm,
      serviceProvider: values.serviceProvider.trim(),
      estimatedCostInr: values.estimatedCostInr,
      finalCostInr: values.finalCostInr,
      status: values.status,
      description: values.description.trim(),
      relatedIncidentId: values.relatedIncidentId?.trim() || undefined,
      operatorRoadworthyReviewed: false,
    };

    set((state) => ({
      maintenance: [record, ...state.maintenance],
      vehicles:
        values.status === 'In progress'
          ? state.vehicles.map((v) =>
              v.id === values.vehicleId ? { ...v, status: 'Under maintenance' } : v,
            )
          : state.vehicles,
      activity: [
        {
          id: `fa-${Date.now()}`,
          workspaceId,
          entityType: 'maintenance',
          entityId: values.vehicleId,
          title: `Maintenance ${id} (${values.status}) logged for ${record.vehicleReg}`,
          description: `${values.category}: ${values.description.trim()}`,
          actor,
          timestamp: 'Just now (Simulated)',
        },
        ...state.activity,
      ],
    }));
    return record;
  },

  updateMaintenanceRecord: (recordId, values, actor) => {
    set((state) => {
      const existing = state.maintenance.find((m) => m.id === recordId);
      if (!existing) return state;
      const nextStatus = values.status ?? existing.status;

      return {
        maintenance: state.maintenance.map((m) =>
          m.id === recordId
            ? {
                ...m,
                ...values,
                completionDate:
                  nextStatus === 'Completed'
                    ? (m.completionDate ?? REFERENCE_TODAY_ISO)
                    : undefined,
              }
            : m,
        ),
        vehicles:
          nextStatus === 'In progress'
            ? state.vehicles.map((v) =>
                v.id === existing.vehicleId ? { ...v, status: 'Under maintenance' } : v,
              )
            : state.vehicles,
        activity: [
          {
            id: `fa-${Date.now()}`,
            workspaceId: existing.workspaceId,
            entityType: 'maintenance',
            entityId: existing.vehicleId,
            title: `Maintenance ${existing.id} moved to ${nextStatus}`,
            description:
              nextStatus === 'Completed'
                ? 'Service logged complete; awaiting explicit operator roadworthy review.'
                : `Updated simulated service order for ${existing.vehicleReg}.`,
            actor,
            timestamp: 'Just now (Simulated)',
          },
          ...state.activity,
        ],
      };
    });
  },

  completeMaintenanceWithReview: ({ recordId, finalCostInr, actor, markRoadworthyNow }) => {
    set((state) => {
      const existing = state.maintenance.find((m) => m.id === recordId);
      if (!existing) return state;

      // Safety rule: completing maintenance NEVER automatically marks vehicle Available
      // unless the operator explicitly performs roadworthy review (markRoadworthyNow === true).
      const reviewed = Boolean(markRoadworthyNow);

      return {
        maintenance: state.maintenance.map((m) =>
          m.id === recordId
            ? {
                ...m,
                status: 'Completed',
                completionDate: REFERENCE_TODAY_ISO,
                finalCostInr: finalCostInr ?? m.finalCostInr ?? m.estimatedCostInr,
                operatorRoadworthyReviewed: reviewed,
                reviewedBy: reviewed ? actor : undefined,
              }
            : m,
        ),
        vehicles: reviewed
          ? state.vehicles.map((v) =>
              v.id === existing.vehicleId &&
              (v.status === 'Under maintenance' || v.status === 'Breakdown reported')
                ? { ...v, status: 'Available', updatedAt: 'Just now (Simulated)' }
                : v,
            )
          : state.vehicles,
        activity: [
          {
            id: `fa-${Date.now()}`,
            workspaceId: existing.workspaceId,
            entityType: 'maintenance',
            entityId: existing.vehicleId,
            title: reviewed
              ? `Maintenance ${existing.id} completed & cleared for service`
              : `Maintenance ${existing.id} completed (Roadworthy review pending)`,
            description: reviewed
              ? `${existing.vehicleReg} cleared by ${actor} after repair completion.`
              : `${existing.vehicleReg} service completed; availability held until explicit operator sign-off.`,
            actor,
            timestamp: 'Just now (Simulated)',
          },
          ...state.activity,
        ],
      };
    });
  },

  approveVehicleRoadworthy: (recordId, actor) => {
    set((state) => {
      const existing = state.maintenance.find((m) => m.id === recordId);
      if (!existing || existing.status !== 'Completed') return state;
      return {
        maintenance: state.maintenance.map((m) =>
          m.id === recordId ? { ...m, operatorRoadworthyReviewed: true, reviewedBy: actor } : m,
        ),
        vehicles: state.vehicles.map((v) =>
          v.id === existing.vehicleId &&
          (v.status === 'Under maintenance' || v.status === 'Breakdown reported')
            ? {
                ...v,
                status: v.assignedDriverId ? 'Assigned' : 'Available',
                updatedAt: 'Just now (Simulated)',
              }
            : v,
        ),
        activity: [
          {
            id: `fa-${Date.now()}`,
            workspaceId: existing.workspaceId,
            entityType: 'maintenance',
            entityId: existing.vehicleId,
            title: `Operator cleared ${existing.vehicleReg} after ${existing.id}`,
            description: 'Simulated operator review confirmed; vehicle availability restored.',
            actor,
            timestamp: 'Just now (Simulated)',
          },
          ...state.activity,
        ],
      };
    });
  },

  updateVehicleDocumentMetadata: (docId, updates, actor) => {
    set((state) => {
      const doc = state.documents.find((d) => d.id === docId);
      if (!doc) return state;
      const status = calculateDocumentStatus(updates.expiryDate);
      return {
        documents: state.documents.map((d) =>
          d.id === docId
            ? {
                ...d,
                expiryDate: updates.expiryDate,
                filePreviewName: updates.filePreviewName ?? d.filePreviewName,
                reminderDaysBefore: updates.reminderDaysBefore ?? d.reminderDaysBefore,
                status,
                verificationStatus: status === 'Expired' ? 'Needs Update' : 'Verified Preview',
              }
            : d,
        ),
        activity: [
          {
            id: `fa-${Date.now()}`,
            workspaceId: doc.workspaceId,
            entityType: 'document',
            entityId: doc.vehicleId,
            title: `${doc.vehicleReg} ${doc.documentType} updated`,
            description: `Simulated expiry updated to ${updates.expiryDate} (${status}).`,
            actor,
            timestamp: 'Just now (Simulated)',
          },
          ...state.activity,
        ],
      };
    });
  },

  setReminderDaysPreference: (days) => set({ reminderDaysPreference: days }),

  logActivity: (event) =>
    set((state) => ({
      activity: [
        { ...event, id: `fa-${Date.now()}-${Math.random().toString(16).slice(2, 6)}` },
        ...state.activity,
      ],
    })),

  resetFleetStore: () =>
    set({
      vehicles: cloneVehicles(),
      documents: cloneVehicleDocs(),
      maintenance: cloneMaintenance(),
      activity: cloneActivity(),
      reminderDaysPreference: 30,
    }),
}));
