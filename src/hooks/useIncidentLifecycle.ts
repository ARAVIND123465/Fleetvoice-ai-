import { useMemo } from 'react';
import { calculateSLAStatus, VALID_INCIDENT_TRANSITIONS } from '@/services/mockIncident.service';
import { useApprovalsStore } from '@/stores/approvals.store';
import { useConversationsStore } from '@/stores/conversations.store';
import { useCustomersStore } from '@/stores/customers.store';
import { useDriversStore } from '@/stores/drivers.store';
import { useFleetStore } from '@/stores/fleet.store';
import { useIncidentsStore } from '@/stores/incidents.store';
import { useShipmentsStore } from '@/stores/shipments.store';
import { useTripsStore } from '@/stores/trips.store';
import { useWorkspaceStore } from '@/stores/workspace.store';

export function useIncidentLifecycle(incidentId: string | undefined) {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const allIncidents = useIncidentsStore((s) => s.incidents);
  const allPlans = useIncidentsStore((s) => s.recoveryPlans);
  const allEscalations = useIncidentsStore((s) => s.escalations);
  const allPolicies = useIncidentsStore((s) => s.slaPolicies);
  const allApprovals = useApprovalsStore((s) => s.requests);

  const vehicles = useFleetStore((s) => s.vehicles);
  const drivers = useDriversStore((s) => s.drivers);
  const shipments = useShipmentsStore((s) => s.shipments);
  const trips = useTripsStore((s) => s.trips);
  const warehouses = useCustomersStore((s) => s.warehouses);
  const calls = useConversationsStore((s) => s.calls);

  return useMemo(() => {
    const incident = allIncidents.find(
      (i) => i.id === incidentId && i.workspaceId === activeWorkspace.id,
    );
    if (!incident) {
      return {
        incident: undefined,
        validNextStatuses: [],
        recoveryPlan: undefined,
        relatedApprovals: [],
        pendingApprovalCount: 0,
        relatedEscalations: [],
        slaStatus: undefined,
        linkedVehicle: undefined,
        linkedDriver: undefined,
        linkedShipment: undefined,
        linkedTrip: undefined,
        linkedWarehouse: undefined,
        linkedCalls: [],
      };
    }

    const validNextStatuses = VALID_INCIDENT_TRANSITIONS[incident.status];
    const recoveryPlan =
      allPlans.find((p) => p.id === incident.recoveryPlanId || p.incidentId === incident.id) ??
      undefined;
    const relatedApprovals = allApprovals.filter(
      (a) =>
        a.workspaceId === activeWorkspace.id &&
        (a.relatedIncidentId === incident.id || incident.relatedApprovalIds.includes(a.id)),
    );
    const pendingApprovalCount = relatedApprovals.filter(
      (a) => a.status === 'Pending' || a.status === 'Revision requested',
    ).length;
    const relatedEscalations = allEscalations.filter(
      (e) => e.workspaceId === activeWorkspace.id && e.incidentId === incident.id,
    );
    const slaStatus = calculateSLAStatus(incident, allPolicies);

    const linkedVehicle = vehicles.find((v) => v.id === incident.vehicleId);
    const linkedDriver = drivers.find((d) => d.id === incident.driverId);
    const linkedShipment = shipments.find((s) => s.id === incident.shipmentId);
    const linkedTrip = trips.find((t) => t.id === incident.tripId);
    const linkedWarehouse = warehouses.find((w) => w.id === incident.warehouseId);
    const linkedCalls = calls.filter(
      (c) =>
        c.workspaceId === activeWorkspace.id &&
        (c.id === incident.conversationId ||
          (incident.shipmentId && c.relatedShipmentId === incident.shipmentId) ||
          (incident.vehicleReg && c.relatedVehicleReg === incident.vehicleReg)),
    );

    return {
      incident,
      validNextStatuses,
      recoveryPlan,
      relatedApprovals,
      pendingApprovalCount,
      relatedEscalations,
      slaStatus,
      linkedVehicle,
      linkedDriver,
      linkedShipment,
      linkedTrip,
      linkedWarehouse,
      linkedCalls,
    };
  }, [
    allIncidents,
    allPlans,
    allEscalations,
    allPolicies,
    allApprovals,
    vehicles,
    drivers,
    shipments,
    trips,
    warehouses,
    calls,
    incidentId,
    activeWorkspace.id,
  ]);
}
