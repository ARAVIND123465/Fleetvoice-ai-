import { create } from 'zustand';
import { INITIAL_TRIPS } from '@/data/trips.mock';
import type { TripFormValues } from '@/schemas/trip.schema';
import { reorderTripStopsList, validateTripDispatch } from '@/services/mockTrip.service';
import type { Trip, TripStatus, TripStop, TripStopStatus, TripStopType } from '@/types/trip.types';
import { useDriversStore } from './drivers.store';
import { useFleetStore } from './fleet.store';
import { useShipmentsStore } from './shipments.store';

function cloneTrips(): Trip[] {
  return INITIAL_TRIPS.map((t) => ({
    ...t,
    shipmentIds: [...t.shipmentIds],
    activityNotes: [...t.activityNotes],
    stops: t.stops.map((s) => ({ ...s })),
  }));
}

export interface TripsStoreState {
  trips: Trip[];

  createTrip: (
    workspaceId: string,
    values: TripFormValues,
    actor: string,
  ) => { ok: boolean; error?: string; trip?: Trip };

  updateTrip: (
    tripId: string,
    values: TripFormValues,
    actor: string,
  ) => { ok: boolean; error?: string };

  addStopToTrip: (params: {
    tripId: string;
    locationName: string;
    stopType: TripStopType;
    estimatedArrival: string;
  }) => void;

  reorderTripStop: (tripId: string, fromIndex: number, direction: 'up' | 'down') => void;

  updateStopStatus: (params: {
    tripId: string;
    stopId: string;
    status: TripStopStatus;
    loadingStatus: TripStop['loadingStatus'];
    skipReason?: string;
  }) => { ok: boolean; error?: string };

  updateTripStatus: (tripId: string, status: TripStatus, actor: string) => void;
  resetTripsStore: () => void;
}

export const useTripsStore = create<TripsStoreState>((set, get) => ({
  trips: cloneTrips(),

  createTrip: (workspaceId, values, actor) => {
    const fleetState = useFleetStore.getState();
    const driverState = useDriversStore.getState();
    const shipmentState = useShipmentsStore.getState();

    const vehicle = values.assignedVehicleId
      ? (fleetState.vehicles.find((v) => v.id === values.assignedVehicleId) ?? null)
      : null;
    const driver = values.assignedDriverId
      ? (driverState.drivers.find((d) => d.id === values.assignedDriverId) ?? null)
      : null;
    const linkedShipments = shipmentState.shipments.filter((s) =>
      values.shipmentIds.includes(s.id),
    );

    const validation = validateTripDispatch({
      vehicle,
      driver,
      associatedShipments: linkedShipments,
      existingTrips: get().trips,
      vehicleDocuments: fleetState.documents,
      driverDocuments: driverState.documents,
    });

    if (!validation.valid) {
      return { ok: false, error: validation.blockingErrors.join(' ') };
    }

    const tripId = `TRP-${Math.floor(400 + Math.random() * 590)}`;
    const newTrip: Trip = {
      id: tripId,
      workspaceId,
      tripName: values.tripName.trim(),
      assignedVehicleId: vehicle?.id ?? null,
      assignedVehicleReg: vehicle?.registrationNumber ?? null,
      assignedDriverId: driver?.id ?? null,
      assignedDriverName: driver?.fullName ?? null,
      origin: values.origin.trim(),
      destination: values.destination.trim(),
      region: values.region,
      shipmentIds: [...values.shipmentIds],
      departureTime: values.departureTime,
      expectedArrival: values.expectedArrival,
      status: vehicle && driver ? 'Assigned' : 'Planned',
      estimatedDistanceKm: values.estimatedDistanceKm,
      progressPct: 0,
      notes: values.notes?.trim() || undefined,
      activityNotes: [`Created trip ${tripId} by ${actor}.`],
      stops: [
        {
          id: `STP-${tripId}-1`,
          sequence: 1,
          locationName: values.origin.trim(),
          stopType: 'Pickup',
          estimatedArrival: values.departureTime,
          status: 'Pending',
          loadingStatus: 'Not started',
        },
        {
          id: `STP-${tripId}-2`,
          sequence: 2,
          locationName: values.destination.trim(),
          stopType: 'Delivery',
          estimatedArrival: values.expectedArrival,
          status: 'Pending',
          loadingStatus: 'Not started',
        },
      ],
    };

    values.shipmentIds.forEach((id) => shipmentState.syncTripRef(id, tripId));

    set((state) => ({ trips: [newTrip, ...state.trips] }));
    return { ok: true, trip: newTrip };
  },

  updateTrip: (tripId, values, actor) => {
    const existing = get().trips.find((t) => t.id === tripId);
    if (!existing) return { ok: false, error: 'Trip not found.' };

    const fleetState = useFleetStore.getState();
    const driverState = useDriversStore.getState();
    const shipmentState = useShipmentsStore.getState();

    const vehicle = values.assignedVehicleId
      ? (fleetState.vehicles.find((v) => v.id === values.assignedVehicleId) ?? null)
      : null;
    const driver = values.assignedDriverId
      ? (driverState.drivers.find((d) => d.id === values.assignedDriverId) ?? null)
      : null;
    const linkedShipments = shipmentState.shipments.filter((s) =>
      values.shipmentIds.includes(s.id),
    );

    const validation = validateTripDispatch({
      tripIdBeingEdited: tripId,
      vehicle,
      driver,
      associatedShipments: linkedShipments,
      existingTrips: get().trips,
      vehicleDocuments: fleetState.documents,
      driverDocuments: driverState.documents,
    });

    if (!validation.valid) {
      return { ok: false, error: validation.blockingErrors.join(' ') };
    }

    values.shipmentIds.forEach((id) => shipmentState.syncTripRef(id, tripId));

    set((state) => ({
      trips: state.trips.map((t) =>
        t.id === tripId
          ? {
              ...t,
              tripName: values.tripName.trim(),
              origin: values.origin.trim(),
              destination: values.destination.trim(),
              region: values.region,
              departureTime: values.departureTime,
              expectedArrival: values.expectedArrival,
              estimatedDistanceKm: values.estimatedDistanceKm,
              assignedVehicleId: vehicle?.id ?? null,
              assignedVehicleReg: vehicle?.registrationNumber ?? null,
              assignedDriverId: driver?.id ?? null,
              assignedDriverName: driver?.fullName ?? null,
              shipmentIds: [...values.shipmentIds],
              notes: values.notes?.trim() || undefined,
              activityNotes: [`Updated trip metadata by ${actor}.`, ...t.activityNotes],
            }
          : t,
      ),
    }));

    return { ok: true };
  },

  addStopToTrip: ({ tripId, locationName, stopType, estimatedArrival }) => {
    if (!locationName.trim()) return;
    set((state) => ({
      trips: state.trips.map((t) => {
        if (t.id !== tripId) return t;
        const nextStop: TripStop = {
          id: `STP-${Date.now().toString().slice(-4)}`,
          sequence: t.stops.length + 1,
          locationName: locationName.trim(),
          stopType,
          estimatedArrival,
          status: 'Pending',
          loadingStatus: 'Not started',
        };
        return {
          ...t,
          stops: [...t.stops, nextStop],
          activityNotes: [`Added stop: ${locationName} (${stopType}).`, ...t.activityNotes],
        };
      }),
    }));
  },

  reorderTripStop: (tripId, fromIndex, direction) => {
    set((state) => ({
      trips: state.trips.map((t) =>
        t.id === tripId ? { ...t, stops: reorderTripStopsList(t.stops, fromIndex, direction) } : t,
      ),
    }));
  },

  updateStopStatus: ({ tripId, stopId, status, loadingStatus, skipReason }) => {
    if (status === 'Skipped' && (!skipReason || skipReason.trim().length < 4)) {
      return {
        ok: false,
        error:
          'An explicit explanation (min 4 characters) is required when skipping a planned stop.',
      };
    }

    set((state) => ({
      trips: state.trips.map((t) => {
        if (t.id !== tripId) return t;
        const nextStops = t.stops.map((s) =>
          s.id === stopId
            ? {
                ...s,
                status,
                loadingStatus,
                skipReason: status === 'Skipped' ? skipReason?.trim() : undefined,
              }
            : s,
        );
        const doneCount = nextStops.filter(
          (s) => s.status === 'Completed' || s.status === 'Skipped',
        ).length;
        const progressPct =
          nextStops.length > 0 ? Math.round((doneCount / nextStops.length) * 100) : 0;

        return {
          ...t,
          stops: nextStops,
          progressPct,
          activityNotes: [
            `Stop updated to ${status}${skipReason ? `: ${skipReason}` : ''}.`,
            ...t.activityNotes,
          ],
        };
      }),
    }));

    return { ok: true };
  },

  updateTripStatus: (tripId, status, actor) => {
    set((state) => ({
      trips: state.trips.map((t) =>
        t.id === tripId
          ? {
              ...t,
              status,
              progressPct: status === 'Completed' ? 100 : t.progressPct,
              activityNotes: [`Trip marked ${status} by ${actor}.`, ...t.activityNotes],
            }
          : t,
      ),
    }));
  },

  resetTripsStore: () => set({ trips: cloneTrips() }),
}));
