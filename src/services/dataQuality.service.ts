import type { DataQualityIssue } from '@/types/analytics.types';
import type { VoiceCall } from '@/types/call.types';
import type { Vehicle } from '@/types/fleet.types';
import type { Incident } from '@/types/incident.types';
import type { Shipment } from '@/types/shipment.types';
import type { VehicleLocation, WarehouseArrival } from '@/types/tracking.types';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidIsoDateString(val: string | undefined | null): boolean {
  if (!val || !ISO_DATE_RE.test(val.trim())) return false;
  const parsed = Date.parse(`${val.trim()}T00:00:00Z`);
  return !Number.isNaN(parsed);
}

export interface DataQualityReport {
  issues: DataQualityIssue[];
  invalidShipmentIds: Set<string>;
  duplicateShipmentIds: Set<string>;
  incompleteCallIds: Set<string>;
  staleVehicleIds: Set<string>;
  incompleteIncidentResolutionIds: Set<string>;
  incompleteWarehouseEventIds: Set<string>;
}

export function detectOperationalDataQualityIssues(params: {
  workspaceId: string;
  shipments: ReadonlyArray<Shipment>;
  vehicles: ReadonlyArray<Vehicle>;
  locations: ReadonlyArray<VehicleLocation>;
  warehouseQueue: ReadonlyArray<WarehouseArrival>;
  calls: ReadonlyArray<VoiceCall>;
  incidents: ReadonlyArray<Incident>;
}): DataQualityReport {
  const { workspaceId, shipments, vehicles, locations, warehouseQueue, calls, incidents } = params;
  const issues: DataQualityIssue[] = [];
  const invalidShipmentIds = new Set<string>();
  const duplicateShipmentIds = new Set<string>();
  const incompleteCallIds = new Set<string>();
  const staleVehicleIds = new Set<string>();
  const incompleteIncidentResolutionIds = new Set<string>();
  const incompleteWarehouseEventIds = new Set<string>();

  const validVehicleIds = new Set(vehicles.map((v) => v.id));
  const seenShipmentRefs = new Set<string>();

  shipments.forEach((s) => {
    if (seenShipmentRefs.has(s.referenceNumber)) {
      duplicateShipmentIds.add(s.id);
      issues.push({
        id: `DQ-DUP-${s.id}`,
        workspaceId,
        issueTitle: `Duplicate shipment reference ${s.referenceNumber}`,
        affectedEntityType: 'Shipment',
        affectedEntityId: s.id,
        category: 'Duplicate operational record',
        severity: 'Critical',
        detectedTimestamp: 'Automated scan (Simulation)',
        metricImpactNote: 'Excluded duplicate record from volume and rate denominators.',
        suggestedReviewAction: 'Inspect Shipment Directory and archive duplicate draft entry.',
      });
    } else {
      seenShipmentRefs.add(s.referenceNumber);
    }

    if (!isValidIsoDateString(s.pickupDate) || !isValidIsoDateString(s.expectedDeliveryDate)) {
      invalidShipmentIds.add(s.id);
      issues.push({
        id: `DQ-TS-${s.id}`,
        workspaceId,
        issueTitle: `Missing or invalid delivery/pickup timestamp on ${s.referenceNumber}`,
        affectedEntityType: 'Shipment',
        affectedEntityId: s.id,
        category: 'Missing shipment timestamp',
        severity: 'Critical',
        detectedTimestamp: 'Automated scan (Simulation)',
        metricImpactNote: 'Excluded from date-bounded and on-time delivery calculations.',
        suggestedReviewAction: 'Edit shipment schedule to enter valid ISO pickup & expected dates.',
      });
    }

    if (
      s.status === 'Delivered' &&
      (!s.eta?.currentEstimatedEta || s.eta.currentEstimatedEta.trim() === '')
    ) {
      invalidShipmentIds.add(s.id);
      issues.push({
        id: `DQ-OUT-${s.id}`,
        workspaceId,
        issueTitle: `Missing final delivery confirmation outcome on ${s.referenceNumber}`,
        affectedEntityType: 'Shipment',
        affectedEntityId: s.id,
        category: 'Missing delivery outcome',
        severity: 'Warning',
        detectedTimestamp: 'Automated scan (Simulation)',
        metricImpactNote: 'Excluded from verified completed delivery rate.',
        suggestedReviewAction: 'Record POD outcome in Shipment Delivery tab.',
      });
    }

    if (s.assignedVehicleId && !validVehicleIds.has(s.assignedVehicleId)) {
      invalidShipmentIds.add(s.id);
      issues.push({
        id: `DQ-VEH-${s.id}`,
        workspaceId,
        issueTitle: `Invalid vehicle reference "${s.assignedVehicleId}" on ${s.referenceNumber}`,
        affectedEntityType: 'Shipment',
        affectedEntityId: s.id,
        category: 'Invalid vehicle reference',
        severity: 'Critical',
        detectedTimestamp: 'Automated scan (Simulation)',
        metricImpactNote: 'Cannot link corridor telemetry or maintenance risk.',
        suggestedReviewAction: 'Reassign an active workspace vehicle in Shipment Dispatch.',
      });
    }
  });

  locations.forEach((loc) => {
    if (
      loc.freshness === 'Stale location' ||
      loc.freshness === 'Offline' ||
      loc.minutesSinceUpdate > 30
    ) {
      staleVehicleIds.add(loc.vehicleId);
      issues.push({
        id: `DQ-GPS-${loc.vehicleId}`,
        workspaceId,
        issueTitle: `Stale tracking telemetry (${loc.minutesSinceUpdate}m old) on ${loc.registrationNumber}`,
        affectedEntityType: 'Tracking',
        affectedEntityId: loc.vehicleId,
        category: 'Stale tracking record',
        severity: 'Warning',
        detectedTimestamp: loc.lastKnownAt,
        metricImpactNote: 'Shipment risk score flags tracking freshness uncertainty.',
        suggestedReviewAction: 'Run manual driver check-in call to confirm current location.',
      });
    }
  });

  warehouseQueue.forEach((wq) => {
    if (!wq.warehouseName.trim() || !wq.arrivalTimestamp.trim() || wq.waitingMinutes < 0) {
      incompleteWarehouseEventIds.add(wq.id);
      issues.push({
        id: `DQ-WH-${wq.id}`,
        workspaceId,
        issueTitle: `Incomplete dock event metadata on queue item ${wq.id}`,
        affectedEntityType: 'Warehouse',
        affectedEntityId: wq.warehouseId || wq.id,
        category: 'Incomplete warehouse event',
        severity: 'Warning',
        detectedTimestamp: 'Automated scan (Simulation)',
        metricImpactNote: 'Excluded from average warehouse waiting calculation.',
        suggestedReviewAction: 'Verify gate check-in timestamp with depot supervisor.',
      });
    }
  });

  calls.forEach((call) => {
    if (call.status === 'Completed' && !call.resolutionOutcome) {
      incompleteCallIds.add(call.id);
      issues.push({
        id: `DQ-CALL-${call.id}`,
        workspaceId,
        issueTitle: `Completed conversation ${call.id} missing verified mock outcome label`,
        affectedEntityType: 'Conversation',
        affectedEntityId: call.id,
        category: 'Missing conversation outcome',
        severity: 'Warning',
        detectedTimestamp: call.metadata.callDateIso || 'Unknown date',
        metricImpactNote: 'Excluded from AI resolution rate numerator/denominator.',
        suggestedReviewAction: 'Review transcript and assign resolution outcome in Quality Review.',
      });
    }
  });

  incidents.forEach((inc) => {
    if (
      (inc.status === 'Resolved' || inc.status === 'Closed') &&
      (typeof inc.createdTimestampMs !== 'number' || !inc.reportedTimestamp)
    ) {
      incompleteIncidentResolutionIds.add(inc.id);
      issues.push({
        id: `DQ-INC-${inc.id}`,
        workspaceId,
        issueTitle: `Incident ${inc.id} missing valid closure/creation timing`,
        affectedEntityType: 'Incident',
        affectedEntityId: inc.id,
        category: 'Unavailable incident resolution timestamp',
        severity: 'Informational',
        detectedTimestamp: inc.lastUpdatedTimestamp,
        metricImpactNote: 'Excluded from mean incident resolution time metric.',
        suggestedReviewAction: 'Inspect timeline audit entry in Incident Command Center.',
      });
    }
  });

  return {
    issues,
    invalidShipmentIds,
    duplicateShipmentIds,
    incompleteCallIds,
    staleVehicleIds,
    incompleteIncidentResolutionIds,
    incompleteWarehouseEventIds,
  };
}
