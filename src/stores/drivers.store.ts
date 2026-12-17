import { create } from 'zustand';
import {
  INITIAL_DRIVER_CHECKINS,
  INITIAL_DRIVER_DOCUMENTS,
  INITIAL_DRIVERS,
} from '@/data/drivers.mock';
import type {
  CheckInConditionStatus,
  Driver,
  DriverAvailability,
  DriverAvailabilityPeriod,
  DriverCheckIn,
  DriverDocument,
} from '@/types/driver.types';
import type { DriverFormValues } from '@/schemas/driver.schema';
import type { VoiceLanguage } from '@/types/onboarding.types';
import { calculateDocumentStatus, REFERENCE_TODAY_ISO } from '@/services/mockFleet.service';
import { useFleetStore } from './fleet.store';

/**
 * NOTE: Stores ONLY simulated demonstration driver profiles, document dates, and check-ins.
 * Stores no real personal identity documents, Aadhaar numbers, or production PII.
 */
function cloneDrivers(): Driver[] {
  return INITIAL_DRIVERS.map((d) => ({
    ...d,
    spokenLanguages: [...d.spokenLanguages],
    schedulePeriods: d.schedulePeriods.map((p) => ({ ...p })),
  }));
}

function cloneDriverDocs(): DriverDocument[] {
  return INITIAL_DRIVER_DOCUMENTS.map((d) => ({ ...d }));
}

function cloneCheckIns(): DriverCheckIn[] {
  return INITIAL_DRIVER_CHECKINS.map((c) => ({ ...c }));
}

export interface DriversStoreState {
  drivers: Driver[];
  documents: DriverDocument[];
  checkIns: DriverCheckIn[];
  reminderDaysPreference: number;

  addDriver: (workspaceId: string, values: DriverFormValues, actor: string) => Driver;
  updateDriver: (driverId: string, values: DriverFormValues, actor: string) => void;
  archiveDriver: (driverId: string, actor: string) => { ok: boolean; error?: string };
  updateDriverAvailability: (
    driverId: string,
    availability: DriverAvailability,
    actor: string,
  ) => void;
  addSchedulePeriod: (
    driverId: string,
    period: Omit<DriverAvailabilityPeriod, 'id'>,
    actor: string,
  ) => void;
  removeSchedulePeriod: (driverId: string, periodId: string) => void;
  syncDriverAssignmentRef: (
    driverId: string,
    vehicleId: string | null,
    availability?: DriverAvailability,
  ) => void;
  syncDriverShipmentRef: (driverId: string, shipmentId: string | null) => void;
  updateDriverDocumentMetadata: (
    docId: string,
    updates: { expiryDate: string; filePreviewName?: string; reminderDaysBefore?: number },
    actor: string,
  ) => void;
  setReminderDaysPreference: (days: number) => void;
  recordSimulatedCheckIn: (params: {
    workspaceId: string;
    driverId: string;
    vehicleId?: string | null;
    vehicleReg?: string;
    shipmentId?: string;
    language?: VoiceLanguage;
    reportedLocation: string;
    reportedVehicleCondition: string;
    reportedShipmentStatus: CheckInConditionStatus;
    reportedIssue: string;
    driverSafelyParkedConfirmed: boolean;
    incidentId?: string | null;
  }) => DriverCheckIn | null;
  resetDriversStore: () => void;
}

export const useDriversStore = create<DriversStoreState>((set, get) => ({
  drivers: cloneDrivers(),
  documents: cloneDriverDocs(),
  checkIns: cloneCheckIns(),
  reminderDaysPreference: 30,

  addDriver: (workspaceId, values, actor) => {
    const id = `drv-${Date.now()}`;
    const code = values.driverCode.trim().toUpperCase();
    const newDriver: Driver = {
      id,
      workspaceId,
      driverCode: code,
      fullName: values.fullName.trim(),
      demoPhone: values.demoPhone.trim(),
      email: values.email?.trim() || undefined,
      preferredLanguage: values.preferredLanguage,
      spokenLanguages: [...new Set([values.preferredLanguage, ...values.spokenLanguages])],
      employmentType: values.employmentType,
      region: values.region,
      homeDepot: values.homeDepot.trim(),
      experienceYears: values.experienceYears,
      licenseCategory: values.licenseCategory,
      demoLicenseNumber: values.demoLicenseNumber.trim().toUpperCase(),
      licenseExpiry: values.licenseExpiry,
      availability: values.availability,
      emergencyContactPlaceholder: values.emergencyContactPlaceholder.trim(),
      assignedVehicleId: null,
      currentShipmentId: null,
      lastReportedLocation: values.homeDepot.trim(),
      lastCheckInAt: 'No check-in yet (Simulated)',
      notes: values.notes?.trim() || undefined,
      schedulePeriods: [],
      archived: false,
      updatedAt: 'Just now (Simulated)',
    };

    const licenseStatus = calculateDocumentStatus(values.licenseExpiry);
    const createdDocs: DriverDocument[] = [
      {
        id: `ddoc-${id}-lic`,
        workspaceId,
        entityKind: 'driver',
        driverId: id,
        driverName: newDriver.fullName,
        documentType: 'Driving license',
        issueDate: REFERENCE_TODAY_ISO,
        expiryDate: values.licenseExpiry,
        status: licenseStatus,
        verificationStatus: licenseStatus === 'Expired' ? 'Needs Update' : 'Verified Preview',
        reminderDaysBefore: get().reminderDaysPreference,
      },
      {
        id: `ddoc-${id}-trn`,
        workspaceId,
        entityKind: 'driver',
        driverId: id,
        driverName: newDriver.fullName,
        documentType: 'Training certificate',
        issueDate: REFERENCE_TODAY_ISO,
        expiryDate: '2027-12-31',
        status: 'Valid',
        verificationStatus: 'Pending Review',
        reminderDaysBefore: get().reminderDaysPreference,
      },
    ];

    useFleetStore.getState().logActivity({
      workspaceId,
      entityType: 'driver',
      entityId: id,
      title: `Driver ${newDriver.fullName} (${code}) added`,
      description: `Preferred voice language: ${newDriver.preferredLanguage} · License class: ${newDriver.licenseCategory}.`,
      actor,
      timestamp: 'Just now (Simulated)',
    });

    set((state) => ({
      drivers: [newDriver, ...state.drivers],
      documents: [...createdDocs, ...state.documents],
    }));

    return newDriver;
  },

  updateDriver: (driverId, values, actor) => {
    set((state) => {
      const existing = state.drivers.find((d) => d.id === driverId);
      if (!existing) return state;
      const code = values.driverCode.trim().toUpperCase();
      const licenseStatus = calculateDocumentStatus(values.licenseExpiry);

      useFleetStore.getState().logActivity({
        workspaceId: existing.workspaceId,
        entityType: 'driver',
        entityId: driverId,
        title: `Driver ${values.fullName} (${code}) updated`,
        description: `Preferred language: ${values.preferredLanguage} · Status: ${values.availability}.`,
        actor,
        timestamp: 'Just now (Simulated)',
      });

      return {
        drivers: state.drivers.map((d) =>
          d.id === driverId
            ? {
                ...d,
                fullName: values.fullName.trim(),
                driverCode: code,
                demoPhone: values.demoPhone.trim(),
                email: values.email?.trim() || undefined,
                preferredLanguage: values.preferredLanguage,
                spokenLanguages: [
                  ...new Set([values.preferredLanguage, ...values.spokenLanguages]),
                ],
                employmentType: values.employmentType,
                region: values.region,
                homeDepot: values.homeDepot.trim(),
                experienceYears: values.experienceYears,
                licenseCategory: values.licenseCategory,
                demoLicenseNumber: values.demoLicenseNumber.trim().toUpperCase(),
                licenseExpiry: values.licenseExpiry,
                availability: values.availability,
                emergencyContactPlaceholder: values.emergencyContactPlaceholder.trim(),
                notes: values.notes?.trim() || undefined,
                updatedAt: 'Just now (Simulated)',
              }
            : d,
        ),
        documents: state.documents.map((doc) =>
          doc.driverId === driverId && doc.documentType === 'Driving license'
            ? {
                ...doc,
                driverName: values.fullName.trim(),
                expiryDate: values.licenseExpiry,
                status: licenseStatus,
                verificationStatus:
                  licenseStatus === 'Expired' ? 'Needs Update' : 'Verified Preview',
              }
            : doc.driverId === driverId
              ? { ...doc, driverName: values.fullName.trim() }
              : doc,
        ),
      };
    });
  },

  archiveDriver: (driverId, actor) => {
    const driver = get().drivers.find((d) => d.id === driverId);
    if (!driver) return { ok: false, error: 'Driver not found.' };
    if (driver.assignedVehicleId || driver.currentShipmentId) {
      return {
        ok: false,
        error: `End active vehicle/shipment assignments before archiving ${driver.fullName}.`,
      };
    }

    useFleetStore.getState().logActivity({
      workspaceId: driver.workspaceId,
      entityType: 'driver',
      entityId: driverId,
      title: `Driver ${driver.fullName} archived`,
      description: 'Marked inactive cleanly in simulated workspace roster.',
      actor,
      timestamp: 'Just now (Simulated)',
    });

    set((state) => ({
      drivers: state.drivers.map((d) =>
        d.id === driverId
          ? { ...d, archived: true, availability: 'Inactive', updatedAt: 'Archived (Simulated)' }
          : d,
      ),
    }));
    return { ok: true };
  },

  updateDriverAvailability: (driverId, availability, actor) => {
    set((state) => {
      const driver = state.drivers.find((d) => d.id === driverId);
      if (!driver) return state;

      useFleetStore.getState().logActivity({
        workspaceId: driver.workspaceId,
        entityType: 'driver',
        entityId: driverId,
        title: `${driver.fullName} availability set to ${availability}`,
        description: `Availability status changed from ${driver.availability} to ${availability}.`,
        actor,
        timestamp: 'Just now (Simulated)',
      });

      return {
        drivers: state.drivers.map((d) =>
          d.id === driverId ? { ...d, availability, updatedAt: 'Just now (Simulated)' } : d,
        ),
      };
    });
  },

  addSchedulePeriod: (driverId, period, actor) => {
    set((state) => {
      const driver = state.drivers.find((d) => d.id === driverId);
      if (!driver) return state;
      const newPeriod: DriverAvailabilityPeriod = {
        ...period,
        id: `sch-${Date.now()}`,
      };

      useFleetStore.getState().logActivity({
        workspaceId: driver.workspaceId,
        entityType: 'driver',
        entityId: driverId,
        title: `${period.type} added for ${driver.fullName}`,
        description: `${period.startDate} to ${period.endDate}: ${period.note}`,
        actor,
        timestamp: 'Just now (Simulated)',
      });

      return {
        drivers: state.drivers.map((d) =>
          d.id === driverId
            ? {
                ...d,
                availability: period.type === 'Scheduled leave' ? 'On leave' : d.availability,
                schedulePeriods: [newPeriod, ...d.schedulePeriods],
                updatedAt: 'Just now (Simulated)',
              }
            : d,
        ),
      };
    });
  },

  removeSchedulePeriod: (driverId, periodId) => {
    set((state) => ({
      drivers: state.drivers.map((d) =>
        d.id === driverId
          ? { ...d, schedulePeriods: d.schedulePeriods.filter((p) => p.id !== periodId) }
          : d,
      ),
    }));
  },

  syncDriverAssignmentRef: (driverId, vehicleId, availability) => {
    set((state) => ({
      drivers: state.drivers.map((d) =>
        d.id === driverId
          ? {
              ...d,
              assignedVehicleId: vehicleId,
              availability: availability ?? (vehicleId ? 'Assigned' : 'Available'),
              updatedAt: 'Just now (Simulated)',
            }
          : d,
      ),
    }));
  },

  syncDriverShipmentRef: (driverId, shipmentId) => {
    set((state) => ({
      drivers: state.drivers.map((d) =>
        d.id === driverId ? { ...d, currentShipmentId: shipmentId } : d,
      ),
    }));
  },

  updateDriverDocumentMetadata: (docId, updates, actor) => {
    set((state) => {
      const doc = state.documents.find((d) => d.id === docId);
      if (!doc) return state;
      const status = calculateDocumentStatus(updates.expiryDate);

      useFleetStore.getState().logActivity({
        workspaceId: doc.workspaceId,
        entityType: 'document',
        entityId: doc.driverId,
        title: `${doc.driverName} ${doc.documentType} updated`,
        description: `Simulated expiry metadata updated to ${updates.expiryDate} (${status}).`,
        actor,
        timestamp: 'Just now (Simulated)',
      });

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
        drivers:
          doc.documentType === 'Driving license'
            ? state.drivers.map((drv) =>
                drv.id === doc.driverId ? { ...drv, licenseExpiry: updates.expiryDate } : drv,
              )
            : state.drivers,
      };
    });
  },

  setReminderDaysPreference: (days) => set({ reminderDaysPreference: days }),

  recordSimulatedCheckIn: (params) => {
    const driver = get().drivers.find((d) => d.id === params.driverId);
    if (!driver) return null;

    const newCheckIn: DriverCheckIn = {
      id: `chk-${Date.now().toString().slice(-4)}`,
      workspaceId: params.workspaceId,
      driverId: driver.id,
      driverName: driver.fullName,
      vehicleId: params.vehicleId ?? driver.assignedVehicleId,
      vehicleReg: params.vehicleReg ?? 'Unassigned',
      shipmentId: params.shipmentId ?? driver.currentShipmentId ?? 'None',
      timestamp: 'Just now (Simulated)',
      language: params.language ?? driver.preferredLanguage,
      reportedLocation: params.reportedLocation,
      reportedVehicleCondition: params.reportedVehicleCondition,
      reportedShipmentStatus: params.reportedShipmentStatus,
      reportedIssue: params.reportedIssue,
      voiceAgentName: 'FleetVoice Check-In Agent',
      conversationId: 'call-504',
      incidentId: params.incidentId ?? null,
      followUpRequired: params.reportedShipmentStatus !== 'Normal',
      driverSafelyParkedConfirmed: params.driverSafelyParkedConfirmed,
    };

    useFleetStore.getState().logActivity({
      workspaceId: params.workspaceId,
      entityType: 'check-in',
      entityId: driver.id,
      title: `Voice check-in recorded for ${driver.fullName}`,
      description: `${params.reportedShipmentStatus} near ${params.reportedLocation} (${newCheckIn.language}).`,
      actor: 'FleetVoice Check-In Agent',
      timestamp: 'Just now (Simulated)',
    });

    set((state) => ({
      checkIns: [newCheckIn, ...state.checkIns],
      drivers: state.drivers.map((d) =>
        d.id === driver.id
          ? {
              ...d,
              lastReportedLocation: params.reportedLocation,
              lastCheckInAt: 'Just now (Simulated)',
              updatedAt: 'Just now (Simulated)',
            }
          : d,
      ),
    }));

    return newCheckIn;
  },

  resetDriversStore: () =>
    set({
      drivers: cloneDrivers(),
      documents: cloneDriverDocs(),
      checkIns: cloneCheckIns(),
      reminderDaysPreference: 30,
    }),
}));
