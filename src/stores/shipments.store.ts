import { create } from 'zustand';
import {
  INITIAL_DELIVERY_CONFIRMATIONS,
  INITIAL_SHIPMENT_EVENTS,
  INITIAL_SHIPMENTS,
} from '@/data/shipments.mock';
import type {
  DeliveryConfirmationFormValues,
  ETAUpdateFormValues,
} from '@/schemas/delivery.schema';
import type { ShipmentFormValues } from '@/schemas/shipment.schema';
import { validateDeliveryConfirmation } from '@/services/mockDelivery.service';
import {
  canTransitionShipmentStatus,
  checkCargoCapacityCompatibility,
  computeDeterministicRevisedEta,
} from '@/services/mockShipment.service';
import type { DeliveryConfirmation } from '@/types/delivery.types';
import type {
  RegistryShipmentStatus,
  Shipment,
  ShipmentEvent,
  ShipmentEventSource,
  ShipmentImportRowValidation,
} from '@/types/shipment.types';
import { useCustomersStore } from './customers.store';
import { useDriversStore } from './drivers.store';
import { useFleetStore } from './fleet.store';

function cloneShipments(): Shipment[] {
  return INITIAL_SHIPMENTS.map((s) => ({
    ...s,
    cargo: { ...s.cargo },
    eta: { ...s.eta },
    relatedIncidentIds: [...s.relatedIncidentIds],
    relatedConversationIds: [...s.relatedConversationIds],
  }));
}

function cloneEvents(): ShipmentEvent[] {
  return INITIAL_SHIPMENT_EVENTS.map((e) => ({ ...e }));
}

function cloneDeliveries(): DeliveryConfirmation[] {
  return INITIAL_DELIVERY_CONFIRMATIONS.map((d) => ({
    ...d,
    proofOfDelivery: { ...d.proofOfDelivery },
  }));
}

export interface ShipmentsStoreState {
  shipments: Shipment[];
  events: ShipmentEvent[];
  deliveries: DeliveryConfirmation[];

  createShipment: (
    workspaceId: string,
    values: ShipmentFormValues,
    actor: string,
    asDraft?: boolean,
  ) => { ok: boolean; error?: string; shipment?: Shipment };

  updateShipment: (
    shipmentId: string,
    values: ShipmentFormValues,
    actor: string,
  ) => { ok: boolean; error?: string };

  transitionShipmentStatus: (params: {
    shipmentId: string;
    nextStatus: RegistryShipmentStatus;
    actor: string;
    source?: ShipmentEventSource;
    note?: string;
  }) => { ok: boolean; error?: string };

  assignVehicleDriverToShipment: (params: {
    shipmentId: string;
    vehicleId: string;
    driverId: string;
    tripId?: string | null;
    actor: string;
  }) => { ok: boolean; error?: string };

  updateShipmentEta: (shipmentId: string, values: ETAUpdateFormValues, actor: string) => void;

  recordDeliveryConfirmation: (params: {
    shipmentId: string;
    values: DeliveryConfirmationFormValues;
    actor: string;
  }) => { ok: boolean; error?: string; confirmation?: DeliveryConfirmation };

  importValidatedRows: (
    workspaceId: string,
    validRows: ReadonlyArray<ShipmentImportRowValidation>,
    actor: string,
  ) => number;

  syncTripRef: (shipmentId: string, tripId: string | null) => void;
  addProposedEvent: (event: Omit<ShipmentEvent, 'id'>) => void;
  resetShipmentsStore: () => void;
}

export const useShipmentsStore = create<ShipmentsStoreState>((set, get) => ({
  shipments: cloneShipments(),
  events: cloneEvents(),
  deliveries: cloneDeliveries(),

  createShipment: (workspaceId, values, actor, asDraft = false) => {
    const cleanRef = values.referenceNumber.trim().toUpperCase();
    const duplicate = get().shipments.some(
      (s) => s.workspaceId === workspaceId && s.id.toUpperCase() === cleanRef,
    );
    if (duplicate) {
      return { ok: false, error: `Shipment reference ${cleanRef} already exists.` };
    }

    const customers = useCustomersStore.getState().customers;
    const warehouses = useCustomersStore.getState().warehouses;
    const vehicles = useFleetStore.getState().vehicles;
    const drivers = useDriversStore.getState().drivers;

    const customer = customers.find((c) => c.id === values.customerId);
    const warehouse = warehouses.find((w) => w.id === values.pickupWarehouseId);
    const vehicle = values.assignedVehicleId
      ? vehicles.find((v) => v.id === values.assignedVehicleId)
      : null;
    const driver = values.assignedDriverId
      ? drivers.find((d) => d.id === values.assignedDriverId)
      : null;

    if (vehicle) {
      const cap = checkCargoCapacityCompatibility(vehicle, values.weightValue, values.weightUnit);
      if (!cap.compatible) {
        return {
          ok: false,
          error: `Cargo weight (${cap.cargoTons.toFixed(1)} tons) exceeds ${vehicle.registrationNumber} capacity (${cap.capacityTons.toFixed(1)} tons).`,
        };
      }
    }

    const initialStatus: RegistryShipmentStatus = asDraft
      ? 'Draft'
      : vehicle && driver
        ? 'Assigned'
        : 'Scheduled';

    const plannedEta = `${values.expectedDeliveryDate} ${values.expectedDeliveryTime}`;
    const newShipment: Shipment = {
      id: cleanRef,
      workspaceId,
      referenceNumber: cleanRef,
      customerId: values.customerId,
      customerName: customer?.companyName ?? 'Demo Customer',
      category: values.category,
      cargo: {
        description: values.cargoDescription.trim(),
        packageCount: values.packageCount,
        weightValue: values.weightValue,
        weightUnit: values.weightUnit,
        volumeCbm: values.volumeCbm,
        specialHandling: values.specialHandling?.trim() || undefined,
        temperatureRequirement: values.temperatureRequirement?.trim() || undefined,
      },
      pickupWarehouseId: values.pickupWarehouseId,
      origin: warehouse?.name ?? 'Origin Depot',
      destination: values.destination.trim(),
      region: values.region,
      pickupDate: values.pickupDate,
      pickupTime: values.pickupTime,
      expectedDeliveryDate: values.expectedDeliveryDate,
      expectedDeliveryTime: values.expectedDeliveryTime,
      priority: values.priority,
      assignedVehicleId: vehicle?.id ?? null,
      assignedVehicleReg: vehicle?.registrationNumber ?? null,
      assignedDriverId: driver?.id ?? null,
      assignedDriverName: driver?.fullName ?? null,
      tripId: null,
      status: initialStatus,
      eta: {
        originalPlannedEta: plannedEta,
        currentEstimatedEta: plannedEta,
        delayDurationMinutes: 0,
        lastEtaUpdate: 'Just now (Simulated)',
        riskLevel: 'On track',
        relatedIncidentId: null,
      },
      notes: values.notes?.trim() || undefined,
      relatedIncidentIds: [],
      relatedConversationIds: [],
      pendingApprovalCount: 0,
      lastUpdatedAt: 'Just now (Simulated)',
    };

    if (vehicle) {
      useFleetStore.getState().syncVehicleShipmentRef(vehicle.id, newShipment.id);
    }
    if (driver) {
      useDriversStore.getState().syncDriverShipmentRef(driver.id, newShipment.id);
    }

    const evt: ShipmentEvent = {
      id: `evt-${Date.now()}`,
      workspaceId,
      shipmentId: newShipment.id,
      eventType: asDraft ? 'Draft shipment saved' : 'Shipment created',
      timestamp: 'Just now (Simulated)',
      source: 'Manual operator update',
      relatedEntity: newShipment.id,
      description: `${values.cargoDescription} (${values.packageCount} pkgs, ${values.weightValue} ${values.weightUnit}) to ${values.destination}.`,
      actor,
      updatedStatus: initialStatus,
    };

    set((state) => ({
      shipments: [newShipment, ...state.shipments],
      events: [evt, ...state.events],
    }));

    return { ok: true, shipment: newShipment };
  },

  updateShipment: (shipmentId, values, actor) => {
    const existing = get().shipments.find((s) => s.id === shipmentId);
    if (!existing) return { ok: false, error: 'Shipment not found.' };

    const vehicles = useFleetStore.getState().vehicles;
    const drivers = useDriversStore.getState().drivers;
    const customers = useCustomersStore.getState().customers;
    const warehouses = useCustomersStore.getState().warehouses;

    const vehicle = values.assignedVehicleId
      ? vehicles.find((v) => v.id === values.assignedVehicleId)
      : null;
    const driver = values.assignedDriverId
      ? drivers.find((d) => d.id === values.assignedDriverId)
      : null;

    if (vehicle) {
      const cap = checkCargoCapacityCompatibility(vehicle, values.weightValue, values.weightUnit);
      if (!cap.compatible) {
        return {
          ok: false,
          error: `Cargo weight (${cap.cargoTons.toFixed(1)} tons) exceeds ${vehicle.registrationNumber} capacity (${cap.capacityTons.toFixed(1)} tons).`,
        };
      }
    }

    const customer = customers.find((c) => c.id === values.customerId);
    const warehouse = warehouses.find((w) => w.id === values.pickupWarehouseId);

    set((state) => ({
      shipments: state.shipments.map((s) =>
        s.id === shipmentId
          ? {
              ...s,
              customerId: values.customerId,
              customerName: customer?.companyName ?? s.customerName,
              category: values.category,
              cargo: {
                description: values.cargoDescription.trim(),
                packageCount: values.packageCount,
                weightValue: values.weightValue,
                weightUnit: values.weightUnit,
                volumeCbm: values.volumeCbm,
                specialHandling: values.specialHandling?.trim() || undefined,
                temperatureRequirement: values.temperatureRequirement?.trim() || undefined,
              },
              pickupWarehouseId: values.pickupWarehouseId,
              origin: warehouse?.name ?? s.origin,
              destination: values.destination.trim(),
              region: values.region,
              pickupDate: values.pickupDate,
              pickupTime: values.pickupTime,
              expectedDeliveryDate: values.expectedDeliveryDate,
              expectedDeliveryTime: values.expectedDeliveryTime,
              priority: values.priority,
              assignedVehicleId: vehicle?.id ?? null,
              assignedVehicleReg: vehicle?.registrationNumber ?? null,
              assignedDriverId: driver?.id ?? null,
              assignedDriverName: driver?.fullName ?? null,
              notes: values.notes?.trim() || undefined,
              lastUpdatedAt: 'Just now (Simulated)',
            }
          : s,
      ),
      events: [
        {
          id: `evt-${Date.now()}`,
          workspaceId: existing.workspaceId,
          shipmentId,
          eventType: 'Shipment details updated',
          timestamp: 'Just now (Simulated)',
          source: 'Manual operator update',
          relatedEntity: shipmentId,
          description: 'Updated cargo quantities, location, or assignment metadata.',
          actor,
        },
        ...state.events,
      ],
    }));

    return { ok: true };
  },

  transitionShipmentStatus: ({ shipmentId, nextStatus, actor, source, note }) => {
    const existing = get().shipments.find((s) => s.id === shipmentId);
    if (!existing) return { ok: false, error: 'Shipment not found.' };
    if (!canTransitionShipmentStatus(existing.status, nextStatus)) {
      return {
        ok: false,
        error: `Invalid shipment lifecycle transition: "${existing.status}" cannot move directly to "${nextStatus}".`,
      };
    }

    if ((nextStatus === 'Delivered' || nextStatus === 'Cancelled') && existing.assignedVehicleId) {
      useFleetStore
        .getState()
        .syncVehicleShipmentRef(existing.assignedVehicleId, null, 'Available');
    }
    if ((nextStatus === 'Delivered' || nextStatus === 'Cancelled') && existing.assignedDriverId) {
      useDriversStore.getState().syncDriverShipmentRef(existing.assignedDriverId, null);
    }

    set((state) => ({
      shipments: state.shipments.map((s) =>
        s.id === shipmentId
          ? { ...s, status: nextStatus, lastUpdatedAt: 'Just now (Simulated)' }
          : s,
      ),
      events: [
        {
          id: `evt-${Date.now()}`,
          workspaceId: existing.workspaceId,
          shipmentId,
          eventType: `Status updated to ${nextStatus}`,
          timestamp: 'Just now (Simulated)',
          source: source ?? 'Manual operator update',
          relatedEntity: shipmentId,
          description: note ?? `Transitioned from ${existing.status} to ${nextStatus}.`,
          actor,
          previousStatus: existing.status,
          updatedStatus: nextStatus,
        },
        ...state.events,
      ],
    }));

    return { ok: true };
  },

  assignVehicleDriverToShipment: ({ shipmentId, vehicleId, driverId, tripId, actor }) => {
    const existing = get().shipments.find((s) => s.id === shipmentId);
    if (!existing) return { ok: false, error: 'Shipment not found.' };

    const fleetState = useFleetStore.getState();
    const driverState = useDriversStore.getState();
    const vehicle = fleetState.vehicles.find((v) => v.id === vehicleId);
    const driver = driverState.drivers.find((d) => d.id === driverId);

    if (!vehicle || !driver) {
      return { ok: false, error: 'Selected vehicle or driver does not exist.' };
    }

    if (vehicle.status === 'Under maintenance' || vehicle.status === 'Breakdown reported') {
      return {
        ok: false,
        error: `Cannot assign ${vehicle.registrationNumber} while "${vehicle.status}".`,
      };
    }

    if (driver.availability === 'On leave' || driver.availability === 'Unavailable') {
      return {
        ok: false,
        error: `Driver ${driver.fullName} is "${driver.availability}" and ineligible.`,
      };
    }

    const cap = checkCargoCapacityCompatibility(
      vehicle,
      existing.cargo.weightValue,
      existing.cargo.weightUnit,
    );
    if (!cap.compatible) {
      return {
        ok: false,
        error: `Cargo weight (${cap.cargoTons.toFixed(1)} tons) exceeds ${vehicle.registrationNumber} capacity (${cap.capacityTons.toFixed(1)} tons).`,
      };
    }

    fleetState.syncVehicleShipmentRef(vehicle.id, shipmentId, 'Assigned');
    driverState.syncDriverShipmentRef(driver.id, shipmentId);

    const nextStatus: RegistryShipmentStatus =
      existing.status === 'Scheduled' || existing.status === 'Draft' ? 'Assigned' : existing.status;

    set((state) => ({
      shipments: state.shipments.map((s) =>
        s.id === shipmentId
          ? {
              ...s,
              assignedVehicleId: vehicle.id,
              assignedVehicleReg: vehicle.registrationNumber,
              assignedDriverId: driver.id,
              assignedDriverName: driver.fullName,
              tripId: tripId ?? s.tripId,
              status: nextStatus,
              lastUpdatedAt: 'Just now (Simulated)',
            }
          : s,
      ),
      events: [
        {
          id: `evt-${Date.now()}`,
          workspaceId: existing.workspaceId,
          shipmentId,
          eventType: 'Vehicle and driver dispatched (Simulated)',
          timestamp: 'Just now (Simulated)',
          source: 'Manual operator update',
          relatedEntity: `${vehicle.registrationNumber} · ${driver.fullName}`,
          description: `Paired ${vehicle.registrationNumber} & ${driver.fullName} cleanly under capacity limit.`,
          actor,
          previousStatus: existing.status,
          updatedStatus: nextStatus,
        },
        ...state.events,
      ],
    }));

    return { ok: true };
  },

  updateShipmentEta: (shipmentId, values, actor) => {
    set((state) => {
      const existing = state.shipments.find((s) => s.id === shipmentId);
      if (!existing) return state;

      const calc = computeDeterministicRevisedEta(
        existing.eta.originalPlannedEta,
        values.delayDurationMinutes,
        values.delayReason,
      );

      const nextStatus: RegistryShipmentStatus =
        values.delayDurationMinutes > 0 &&
        existing.status !== 'Delivered' &&
        existing.status !== 'Cancelled'
          ? 'Delayed'
          : existing.status;

      return {
        shipments: state.shipments.map((s) =>
          s.id === shipmentId
            ? {
                ...s,
                status: nextStatus,
                eta: {
                  ...s.eta,
                  currentEstimatedEta: values.currentEstimatedEta,
                  delayDurationMinutes: values.delayDurationMinutes,
                  delayReason: values.delayReason,
                  lastEtaUpdate: 'Just now (Simulated)',
                  riskLevel: calc.riskLevel,
                  proposedRecoveryAction: values.proposedRecoveryAction,
                },
                lastUpdatedAt: 'Just now (Simulated)',
              }
            : s,
        ),
        events: [
          {
            id: `evt-${Date.now()}`,
            workspaceId: existing.workspaceId,
            shipmentId,
            eventType: 'Simulated ETA updated',
            timestamp: 'Just now (Simulated)',
            source: 'Manual operator update',
            relatedEntity: shipmentId,
            description: `ETA adjusted to ${values.currentEstimatedEta} (+${values.delayDurationMinutes}m · ${values.delayReason}).`,
            actor,
            previousStatus: existing.status,
            updatedStatus: nextStatus,
          },
          ...state.events,
        ],
      };
    });
  },

  recordDeliveryConfirmation: ({ shipmentId, values, actor }) => {
    const existing = get().shipments.find((s) => s.id === shipmentId);
    if (!existing) return { ok: false, error: 'Shipment not found.' };

    const check = validateDeliveryConfirmation(existing.cargo.packageCount, values);
    if (check.hasDiscrepancy && !values.discrepancyReviewedByOperator) {
      return { ok: false, error: check.warningMessage ?? 'Operator discrepancy review required.' };
    }

    const confirmation: DeliveryConfirmation = {
      id: `DEL-${Date.now().toString().slice(-4)}`,
      workspaceId: existing.workspaceId,
      shipmentId,
      deliveredAt: values.deliveredAt,
      recipientNamePlaceholder: values.recipientNamePlaceholder,
      deliveredPackageCount: values.deliveredPackageCount,
      missingPackageCount: values.missingPackageCount,
      damagedPackageCount: values.damagedPackageCount,
      condition: values.condition,
      notes: values.notes,
      confirmationMethod: values.confirmationMethod,
      discrepancyReviewedByOperator: values.discrepancyReviewedByOperator,
      exceptionReported: check.hasDiscrepancy || values.condition === 'Rejected',
      proofOfDelivery: {
        referenceId: `POD-${shipmentId}-SIM`,
        documentLabel: values.documentLabel,
        capturedAt: values.deliveredAt,
        simulatedOnly: true,
      },
    };

    const nextStatus: RegistryShipmentStatus =
      values.condition === 'Rejected' ? 'Delivery failed' : 'Delivered';

    if (existing.assignedVehicleId) {
      useFleetStore.getState().syncVehicleShipmentRef(existing.assignedVehicleId, null);
    }
    if (existing.assignedDriverId) {
      useDriversStore.getState().syncDriverShipmentRef(existing.assignedDriverId, null);
    }

    set((state) => ({
      deliveries: [confirmation, ...state.deliveries],
      shipments: state.shipments.map((s) =>
        s.id === shipmentId
          ? {
              ...s,
              status: nextStatus,
              lastUpdatedAt: 'Just now (Simulated)',
            }
          : s,
      ),
      events: [
        {
          id: `evt-${Date.now()}`,
          workspaceId: existing.workspaceId,
          shipmentId,
          eventType:
            nextStatus === 'Delivered' ? 'Delivery confirmed (Simulated POD)' : 'Delivery failed',
          timestamp: 'Just now (Simulated)',
          source:
            values.confirmationMethod === 'Simulated driver voice confirmation'
              ? 'Simulated voice agent'
              : 'Manual operator update',
          relatedEntity: confirmation.proofOfDelivery.referenceId,
          description: `${values.deliveredPackageCount} pkg(s) logged (${values.condition}). ${values.notes}`,
          actor,
          previousStatus: existing.status,
          updatedStatus: nextStatus,
        },
        ...state.events,
      ],
    }));

    return { ok: true, confirmation };
  },

  importValidatedRows: (workspaceId, validRows, actor) => {
    const validOnly = validRows.filter((r) => r.valid && !r.isDuplicate);
    if (validOnly.length === 0) return 0;

    const existingIds = new Set(get().shipments.map((s) => s.id.toUpperCase()));
    const newShipments: Shipment[] = [];
    const newEvents: ShipmentEvent[] = [];

    validOnly.forEach((row) => {
      if (existingIds.has(row.shipmentId.toUpperCase())) return;
      existingIds.add(row.shipmentId.toUpperCase());
      const plannedEta = `${row.expectedDeliveryDate} 18:00 IST`;
      newShipments.push({
        id: row.shipmentId,
        workspaceId,
        referenceNumber: row.shipmentId,
        customerId: 'CUST-101',
        customerName: row.customerName,
        category: 'General freight',
        cargo: {
          description: row.cargoDescription,
          packageCount: row.packageCount,
          weightValue: row.weightKg,
          weightUnit: 'kg',
          volumeCbm: Math.max(2, Math.round(row.weightKg / 350)),
        },
        pickupWarehouseId: 'WH-BLR-PNY',
        origin: row.origin,
        destination: row.destination,
        region: 'Tamil Nadu',
        pickupDate: row.pickupDate,
        pickupTime: '09:00 IST',
        expectedDeliveryDate: row.expectedDeliveryDate,
        expectedDeliveryTime: '18:00 IST',
        priority: row.priority,
        assignedVehicleId: null,
        assignedVehicleReg: null,
        assignedDriverId: null,
        assignedDriverName: null,
        tripId: null,
        status: 'Scheduled',
        eta: {
          originalPlannedEta: plannedEta,
          currentEstimatedEta: plannedEta,
          delayDurationMinutes: 0,
          lastEtaUpdate: 'Imported (Simulated)',
          riskLevel: 'On track',
          relatedIncidentId: null,
        },
        relatedIncidentIds: [],
        relatedConversationIds: [],
        pendingApprovalCount: 0,
        lastUpdatedAt: 'Imported (Simulated)',
      });
      newEvents.push({
        id: `evt-imp-${row.shipmentId}-${Date.now()}`,
        workspaceId,
        shipmentId: row.shipmentId,
        eventType: 'Bulk CSV import recorded',
        timestamp: 'Just now (Simulated)',
        source: 'Manual operator update',
        relatedEntity: row.shipmentId,
        description: `Imported locally from browser CSV (${row.packageCount} pkgs, ${row.weightKg} kg).`,
        actor,
        updatedStatus: 'Scheduled',
      });
    });

    set((state) => ({
      shipments: [...newShipments, ...state.shipments],
      events: [...newEvents, ...state.events],
    }));
    return newShipments.length;
  },

  syncTripRef: (shipmentId, tripId) => {
    set((state) => ({
      shipments: state.shipments.map((s) => (s.id === shipmentId ? { ...s, tripId } : s)),
    }));
  },

  addProposedEvent: (event) => {
    set((state) => ({
      events: [{ ...event, id: `evt-${Date.now()}` }, ...state.events],
    }));
  },

  resetShipmentsStore: () =>
    set({
      shipments: cloneShipments(),
      events: cloneEvents(),
      deliveries: cloneDeliveries(),
    }),
}));
