import { SHIPMENT_RISK_HISTORY_BASELINE } from '@/data/predictions.mock';
import type { Warehouse } from '@/types/customer.types';
import type { Vehicle } from '@/types/fleet.types';
import type { Incident } from '@/types/incident.types';
import type { MaintenanceRecord } from '@/types/maintenance.types';
import type {
  MaintenanceAssessment,
  MaintenanceReviewPriority,
  RiskCategory,
  RiskFactor,
  ScenarioConfiguration,
  ScenarioOutcome,
  ShipmentDelayAssessment,
  WarehouseCongestionAssessment,
} from '@/types/prediction.types';
import type { Shipment } from '@/types/shipment.types';
import type { VehicleLocation, WarehouseArrival } from '@/types/tracking.types';
import { isValidIsoDateString } from './dataQuality.service';

function classifyRiskScore(score: number | null): RiskCategory {
  if (score === null) return 'Unknown';
  if (score >= 70) return 'High';
  if (score >= 40) return 'Medium';
  return 'Low';
}

export function assessShipmentsDelayRisk(params: {
  workspaceId: string;
  shipments: ReadonlyArray<Shipment>;
  vehicles: ReadonlyArray<Vehicle>;
  locations: ReadonlyArray<VehicleLocation>;
  incidents: ReadonlyArray<Incident>;
  warehouseQueue: ReadonlyArray<WarehouseArrival>;
}): ShipmentDelayAssessment[] {
  const { workspaceId, shipments, vehicles, locations, incidents, warehouseQueue } = params;
  const vehicleMap = new Map(vehicles.map((v) => [v.id, v]));
  const locationMap = new Map(locations.map((l) => [l.vehicleId, l]));

  return shipments
    .filter((s) => s.workspaceId === workspaceId && s.status !== 'Cancelled')
    .map((s) => {
      const factors: RiskFactor[] = [];
      const missingFeatures: string[] = [];
      let score = 12;

      const vehicle = s.assignedVehicleId ? vehicleMap.get(s.assignedVehicleId) : undefined;
      const loc = s.assignedVehicleId ? locationMap.get(s.assignedVehicleId) : undefined;
      const linkedIncs = incidents.filter(
        (i) =>
          i.workspaceId === workspaceId &&
          (i.shipmentId === s.id || s.relatedIncidentIds.includes(i.id)),
      );
      const waitEvent = warehouseQueue.find(
        (wq) => wq.workspaceId === workspaceId && wq.shipmentId === s.id,
      );

      if (!isValidIsoDateString(s.expectedDeliveryDate)) {
        missingFeatures.push('expectedDeliveryDate timestamp missing or invalid');
      }
      if (!loc) {
        missingFeatures.push('Simulated vehicle location ping unavailable');
      }

      if (s.eta.delayDurationMinutes > 0) {
        const delayPoints = Math.min(40, Math.round(s.eta.delayDurationMinutes * 0.45));
        score += delayPoints;
        factors.push({
          id: `RF-ETA-${s.id}`,
          label: 'Revised ETA exceeds promised delivery time',
          impactWeight: delayPoints,
          contributingRecordId: s.id,
          contributingRecordType: 'Shipment',
          evidenceSummary: `Current revised ETA shows +${s.eta.delayDurationMinutes} mins beyond original promised window (${s.eta.originalPlannedEta}).`,
        });
      }

      const criticalBreakdown = linkedIncs.find(
        (inc) =>
          inc.category === 'Vehicle breakdown' &&
          inc.status !== 'Resolved' &&
          inc.status !== 'Closed',
      );
      if (criticalBreakdown) {
        score += 42;
        factors.push({
          id: `RF-BRK-${criticalBreakdown.id}`,
          label: 'Existing vehicle breakdown incident',
          impactWeight: 42,
          contributingRecordId: criticalBreakdown.id,
          contributingRecordType: 'Incident',
          evidenceSummary: `${criticalBreakdown.title} (${criticalBreakdown.status}) affects transit completion.`,
        });
      } else if (linkedIncs.some((i) => i.status !== 'Resolved' && i.status !== 'Closed')) {
        score += 24;
        factors.push({
          id: `RF-INC-${linkedIncs[0].id}`,
          label: 'Active shipment operational exception',
          impactWeight: 24,
          contributingRecordId: linkedIncs[0].id,
          contributingRecordType: 'Incident',
          evidenceSummary: linkedIncs[0].title,
        });
      }

      if (waitEvent && waitEvent.waitingMinutes > 40) {
        score += 22;
        factors.push({
          id: `RF-WH-${waitEvent.id}`,
          label: 'Warehouse waiting threshold exceeded',
          impactWeight: 22,
          contributingRecordId: waitEvent.warehouseId,
          contributingRecordType: 'Warehouse',
          evidenceSummary: `${waitEvent.warehouseName} dock queue wait at ${waitEvent.waitingMinutes}m (threshold 40m).`,
        });
      }

      if (loc && (loc.freshness === 'Stale location' || loc.freshness === 'Offline')) {
        score += 18;
        factors.push({
          id: `RF-GPS-${loc.vehicleId}`,
          label: 'Tracking information is stale',
          impactWeight: 18,
          contributingRecordId: loc.vehicleId,
          contributingRecordType: 'Tracking',
          evidenceSummary: `Last location update recorded ${loc.minutesSinceUpdate}m ago (${loc.freshness}).`,
        });
      }

      if (vehicle && vehicle.status === 'Under maintenance') {
        score += 20;
        factors.push({
          id: `RF-VEH-${vehicle.id}`,
          label: 'Assigned vehicle flagged Under maintenance',
          impactWeight: 20,
          contributingRecordId: vehicle.id,
          contributingRecordType: 'Vehicle',
          evidenceSummary: `${vehicle.registrationNumber} status requires dispatch replacement check.`,
        });
      }

      if (s.status === 'Delivered') {
        score = s.eta.delayDurationMinutes > 15 ? 35 : 5;
      }

      const criticallyIncomplete =
        !isValidIsoDateString(s.expectedDeliveryDate) && factors.length === 0;
      const numericScore = criticallyIncomplete ? null : Math.min(98, Math.max(5, score));
      const category = classifyRiskScore(numericScore);

      const historySnapshots = SHIPMENT_RISK_HISTORY_BASELINE[s.id] ?? [
        {
          timestamp: s.lastUpdatedAt,
          score: numericScore,
          category,
          note: `Deterministic score computed from ${factors.length} contributing fixture factor(s).`,
        },
      ];

      return {
        id: `PRED-SHP-${s.id}`,
        workspaceId,
        objective: 'Estimate simulated shipment delay escalation risk prior to SLA miss.',
        targetEntityId: s.id,
        targetEntityLabel: `${s.referenceNumber} · ${s.origin} -> ${s.destination}`,
        risk: {
          numericScore,
          category,
          scoreDisclaimer: 'Illustrative rule-based risk score (Not a calibrated probability)',
        },
        dataCompletenessPct: Math.max(40, 100 - missingFeatures.length * 25),
        dataFreshnessLabel: loc ? loc.lastKnownAt : 'Location feed unavailable',
        missingInputFeatures: missingFeatures,
        factors,
        assessmentTimestamp: 'Simulated live evaluation (Rule Engine)',
        limitationsNote:
          'Deterministic score built strictly from mock shipment, incident, warehouse queue, and tracking fixtures. Not a trained ML probability.',
        recommendedHumanReview:
          category === 'High'
            ? 'Review standby recovery vehicle options and approve customer ETA communication.'
            : category === 'Medium'
              ? 'Monitor corridor progress and trigger automated check-in if delay exceeds 30 mins.'
              : 'No urgent escalation indicated from current fixtures.',
        shipmentId: s.id,
        shipmentStatus: s.status,
        customerName: s.customerName,
        corridor: `${s.origin} -> ${s.destination}`,
        assignedVehicleId: s.assignedVehicleId,
        assignedVehicleReg: s.assignedVehicleReg,
        assignedDriverId: s.assignedDriverId,
        assignedDriverName: s.assignedDriverName,
        currentLocation: loc ? loc.currentLocationLabel : s.origin,
        plannedDeliveryTime: s.eta.originalPlannedEta,
        currentEstimatedDeliveryTime: s.eta.currentEstimatedEta,
        estimatedDelayRangeMinutes:
          s.eta.delayDurationMinutes > 0
            ? `+${s.eta.delayDurationMinutes} to +${s.eta.delayDurationMinutes + 25} mins (Sim)`
            : '0 to +15 mins (On Track Sim)',
        priority: s.priority,
        relatedIncidentIds: s.relatedIncidentIds,
        relatedConversationIds: s.relatedConversationIds,
        historySnapshots,
      };
    });
}

export function assessFleetMaintenancePriority(params: {
  workspaceId: string;
  vehicles: ReadonlyArray<Vehicle>;
  maintenance: ReadonlyArray<MaintenanceRecord>;
  incidents: ReadonlyArray<Incident>;
}): MaintenanceAssessment[] {
  const { workspaceId, vehicles, maintenance, incidents } = params;

  return vehicles
    .filter((v) => v.workspaceId === workspaceId && !v.archived)
    .map((v) => {
      const vehMaint = maintenance.filter(
        (m) => m.workspaceId === workspaceId && m.vehicleId === v.id && m.status !== 'Cancelled',
      );
      const breakdownCount = incidents.filter(
        (i) =>
          i.workspaceId === workspaceId &&
          i.vehicleId === v.id &&
          i.category === 'Vehicle breakdown',
      ).length;
      const openIssues = vehMaint.filter(
        (m) => m.status === 'Scheduled' || m.status === 'In progress' || m.status === 'Overdue',
      ).length;
      const hasOverdue = vehMaint.some((m) => m.status === 'Overdue');
      const factors: string[] = [];

      if (v.status === 'Breakdown reported' || breakdownCount > 0) {
        factors.push(`${breakdownCount || 1} recent/open breakdown record(s)`);
      }
      if (hasOverdue) factors.push('Overdue preventive service item recorded');
      if (v.odometerKm >= 140000)
        factors.push(`High mileage reading (${v.odometerKm.toLocaleString()} km)`);
      if (openIssues > 0) factors.push(`${openIssues} unreviewed workshop maintenance task(s)`);

      let reviewPriority: MaintenanceReviewPriority = 'Routine';
      if (!v.nextServiceDate && vehMaint.length === 0) {
        reviewPriority = 'Insufficient information';
      } else if (
        v.status === 'Breakdown reported' ||
        hasOverdue ||
        (v.odometerKm >= 150000 && openIssues > 0)
      ) {
        reviewPriority = 'High-priority inspection';
      } else if (openIssues > 0 || v.odometerKm >= 115000) {
        reviewPriority = 'Review recommended';
      }

      const lastMaint =
        vehMaint.find((m) => m.completionDate)?.completionDate ?? 'Not recorded in mock';

      return {
        id: `MNT-PRED-${v.id}`,
        workspaceId,
        vehicleId: v.id,
        registrationNumber: v.registrationNumber,
        vehicleCategory: v.vehicleType,
        odometerKm: Number.isFinite(v.odometerKm) ? v.odometerKm : null,
        lastMaintenanceDate: lastMaint,
        nextScheduledMaintenance: v.nextServiceDate || 'Not set',
        recentBreakdownCount: breakdownCount,
        openMaintenanceIssues: openIssues,
        reviewPriority,
        contributingFactors:
          factors.length > 0 ? factors : ['Within standard mock mileage & schedule window'],
        requiresQualifiedInspectionNote:
          'Does NOT certify mechanical roadworthiness. Qualified human mechanic inspection is mandatory.',
      };
    });
}

export function assessWarehouseCongestion(params: {
  workspaceId: string;
  warehouses: ReadonlyArray<Warehouse>;
  warehouseQueue: ReadonlyArray<WarehouseArrival>;
  incidents: ReadonlyArray<Incident>;
}): WarehouseCongestionAssessment[] {
  const { workspaceId, warehouses, warehouseQueue, incidents } = params;

  return warehouses
    .filter((w) => w.workspaceId === workspaceId)
    .map((wh) => {
      const queue = warehouseQueue.filter(
        (q) => q.workspaceId === workspaceId && q.warehouseId === wh.id,
      );
      const activeQueue = queue.filter((q) => q.handlingStatus !== 'Done');
      const whIncidents = incidents.filter(
        (i) => i.workspaceId === workspaceId && i.warehouseId === wh.id && i.status !== 'Closed',
      );
      const avgWait =
        queue.length > 0
          ? Math.round(queue.reduce((s, q) => s + Math.max(0, q.waitingMinutes), 0) / queue.length)
          : null;

      const factors: string[] = [];
      if (wh.status === 'Congested') factors.push('Warehouse operational status flagged Congested');
      if (activeQueue.some((q) => q.waitingMinutes > 40)) {
        factors.push('Vehicle waiting exceeds 40m threshold');
      }
      if (whIncidents.length > 0) {
        factors.push(`${whIncidents.length} open operational exception(s) at dock`);
      }

      let risk: RiskCategory = 'Low';
      if (queue.length === 0 && wh.status !== 'Congested') {
        risk = 'Unknown';
      } else if (wh.status === 'Congested' || (avgWait ?? 0) >= 40) {
        risk = 'High';
      } else if (activeQueue.length >= 1 || (avgWait ?? 0) >= 25) {
        risk = 'Medium';
      }

      return {
        id: `WH-PRED-${wh.id}`,
        workspaceId,
        warehouseId: wh.id,
        warehouseName: wh.name,
        operatingHours: wh.operatingHours,
        currentQueueSize: activeQueue.length,
        expectedArrivals: queue.length + 2,
        historicalAvgWaitingMinutes: avgWait,
        simulatedWaitingRangeMinutes:
          risk === 'High'
            ? '40–65 mins (Sim)'
            : risk === 'Medium'
              ? '20–39 mins (Sim)'
              : risk === 'Low'
                ? '10–20 mins (Sim)'
                : 'Insufficient queue events',
        congestionRisk: risk,
        dataFreshness: queue[0]?.arrivalTimestamp ?? 'No recent arrival scan',
        contributingFactors: factors.length > 0 ? factors : ['Normal simulated bay flow'],
        recommendedCoordinationAction:
          risk === 'High'
            ? 'Coordinate inbound staging buffer call with dock supervisor before departure.'
            : 'Maintain standard gate check-in sequence.',
      };
    });
}

export function simulateWhatIfScenario(config: ScenarioConfiguration): ScenarioOutcome {
  const availabilityPenalty = Math.max(0, 90 - config.vehicleAvailabilityPct) * 0.7;
  const volumePressure = Math.max(0, config.shipmentVolumeMultiplierPct - 100) * 0.35;
  const workflowRelief = Math.max(0, config.workflowCompletionRatePct - 70) * 0.2;

  const estimatedAvgDeliveryDelayMinutes = Math.max(
    0,
    Math.round(
      config.additionalWarehouseWaitMinutes * 0.65 +
        config.estimatedRouteDelayMinutes * 0.85 +
        availabilityPenalty +
        volumePressure -
        workflowRelief,
    ),
  );

  const rawRisk = Math.min(
    99,
    Math.max(
      8,
      Math.round(
        estimatedAvgDeliveryDelayMinutes * 1.15 +
          Math.max(0, 100 - config.vehicleAvailabilityPct) * 0.6,
      ),
    ),
  );

  const dailyBaselineCalls = Math.round(80 * (config.shipmentVolumeMultiplierPct / 100));
  const manualFraction = (100 - config.voiceAgentResolutionRatePct) / 100;
  const estimatedDailyCoordinationHours = Number(
    ((dailyBaselineCalls * manualFraction * config.avgManualCallDurationMinutes) / 60).toFixed(1),
  );

  const automatedCallsMonthly =
    dailyBaselineCalls * (config.voiceAgentResolutionRatePct / 100) * 26;
  const estimatedMonthlyTimeSavingsHours = Math.round(
    (automatedCallsMonthly * config.avgManualCallDurationMinutes) / 60,
  );
  const estimatedMonthlyCostDeltaInr = Math.round(
    estimatedMonthlyTimeSavingsHours * 450 - automatedCallsMonthly * 1.4,
  );

  return {
    estimatedAvgDeliveryDelayMinutes,
    simulatedRiskIndex: rawRisk,
    simulatedRiskCategory: rawRisk >= 70 ? 'High' : rawRisk >= 40 ? 'Medium' : 'Low',
    estimatedDailyCoordinationHours,
    estimatedMonthlyTimeSavingsHours,
    estimatedMonthlyCostDeltaInr,
    formulaNotes: [
      'Delay = 0.65*(WH Wait) + 0.85*(Route Delay) + AvailabilityPenalty + VolumePressure - WorkflowRelief',
      'Manual Hours/day = DailyCalls * (1 - AI_Resolution%) * AvgCallMinutes / 60',
      'Scenario state runs strictly in memory and NEVER mutates live shipments, fleet, or incident records.',
    ],
  };
}
