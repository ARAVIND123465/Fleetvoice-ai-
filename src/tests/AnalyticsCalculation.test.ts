import { describe, expect, it } from 'vitest';
import { INITIAL_WORKSPACE_CALLS } from '@/data/conversations.mock';
import { INITIAL_FLEET_VEHICLES } from '@/data/fleet.mock';
import { INITIAL_ENTERPRISE_INCIDENTS } from '@/data/incidents.mock';
import { DEFAULT_COST_ASSUMPTION } from '@/data/predictions.mock';
import { INITIAL_SHIPMENTS } from '@/data/shipments.mock';
import { computeExecutiveAnalytics } from '@/services/analyticsCalculation.service';
import type { AnalyticsFilter } from '@/types/analytics.types';
import type { VoiceCall } from '@/types/call.types';
import type { WorkflowExecution } from '@/types/workflowExecution.types';

const BASE_FILTER: AnalyticsFilter = {
  workspaceId: 'ws-primary',
  dateRange: {
    preset: 'Last 30 days',
    startDateIso: '2026-11-17',
    endDateIso: '2026-12-16',
    comparisonPreset: 'Previous period',
  },
  region: 'All Regions',
  vehicleCategory: 'All',
  shipmentCategory: 'All',
  customerId: 'All',
  warehouseId: 'All',
  voiceAgentId: 'All',
  incidentCategory: 'All',
};

describe('Task 18 — Centralized Analytics Calculation Service & Edge Case Safety', () => {
  it('handles empty datasets and zero denominators by returning Unavailable instead of NaN or fake percentages', () => {
    const res = computeExecutiveAnalytics({
      filter: BASE_FILTER,
      costAssumption: DEFAULT_COST_ASSUMPTION,
      shipments: [],
      vehicles: [],
      locations: [],
      warehouseQueue: [],
      calls: [],
      incidents: [],
      workflowExecutions: [],
    });

    expect(res.hasAnyRecords).toBe(false);
    expect(res.metrics.onTimeDeliveryRate.value).toBeNull();
    expect(res.metrics.onTimeDeliveryRate.displayValue).toBe('Unavailable');
    expect(res.metrics.fleetUtilization.displayValue).toBe('Unavailable');
    expect(res.metrics.aiResolutionRate.displayValue).toBe('Unavailable');
    expect(res.metrics.avgIncidentResolutionTime.displayValue).toBe('Unavailable');
    expect(res.metrics.workflowSuccessRate.displayValue).toBe('Unavailable');
  });

  it('excludes shipments with invalid/missing timestamps and flags them in Data Quality without silent replacement', () => {
    const corruptedShipment = {
      ...INITIAL_SHIPMENTS[0],
      id: 'SHP-BAD-DATE',
      referenceNumber: 'SHP-BAD-DATE',
      pickupDate: 'not-a-date',
      expectedDeliveryDate: '',
      status: 'Delivered' as const,
    };

    const res = computeExecutiveAnalytics({
      filter: BASE_FILTER,
      costAssumption: DEFAULT_COST_ASSUMPTION,
      shipments: [corruptedShipment],
      vehicles: INITIAL_FLEET_VEHICLES,
      locations: [],
      warehouseQueue: [],
      calls: [],
      incidents: [],
      workflowExecutions: [],
    });

    expect(res.metrics.totalShipments.value).toBe(0);
    expect(res.totalExcludedRecords).toBeGreaterThanOrEqual(1);
    expect(res.dataQualityIssues.some((i) => i.affectedEntityId === 'SHP-BAD-DATE')).toBe(true);
  });

  it('does not count Failed or In-progress calls in AI Resolution Rate or proposed workflow runs as Completed', () => {
    const failedCall: VoiceCall = {
      ...INITIAL_WORKSPACE_CALLS[0],
      id: 'call-fail-only',
      workspaceId: 'ws-primary',
      status: 'Failed',
      resolutionOutcome: 'Failed',
      metadata: { ...INITIAL_WORKSPACE_CALLS[0].metadata, callDateIso: '2026-12-16' },
    };

    const pendingApprovalRun: WorkflowExecution = {
      id: 'EXE-PENDING-1',
      workspaceId: 'ws-primary',
      workflowId: 'WF-201',
      workflowName: 'Breakdown Recovery',
      workflowVersion: 1,
      triggerType: 'Shipment Delayed',
      triggerPayloadJson: '{}',
      status: 'Awaiting approval',
      startTime: '14:30',
      endTime: null,
      durationMs: 120,
      executedNodeCount: 2,
      failedNodeCount: 0,
      approvalStatus: 'Pending',
      pendingApprovalNodeId: 'n-apr-1',
      linkedApprovalId: 'APR-301',
      linkedIncidentId: null,
      linkedShipmentId: 'SHP-4812',
      nodeExecutions: [],
      logs: [],
      isolatedTestRun: false,
      simulationOutcomeNote: 'Waiting for dispatcher',
    };

    const res = computeExecutiveAnalytics({
      filter: BASE_FILTER,
      costAssumption: DEFAULT_COST_ASSUMPTION,
      shipments: [],
      vehicles: [],
      locations: [],
      warehouseQueue: [],
      calls: [failedCall],
      incidents: [],
      workflowExecutions: [pendingApprovalRun],
    });

    expect(res.metrics.totalVoiceConversations.value).toBe(1);
    expect(res.metrics.aiResolutionRate.displayValue).toBe('Unavailable');
    expect(res.metrics.workflowSuccessRate.displayValue).toBe('Unavailable');
  });

  it('computes shipment, fleet, conversation, and incident metrics accurately from shared workspace fixtures', () => {
    const res = computeExecutiveAnalytics({
      filter: BASE_FILTER,
      costAssumption: DEFAULT_COST_ASSUMPTION,
      shipments: INITIAL_SHIPMENTS,
      vehicles: INITIAL_FLEET_VEHICLES,
      locations: [],
      warehouseQueue: [],
      calls: INITIAL_WORKSPACE_CALLS,
      incidents: INITIAL_ENTERPRISE_INCIDENTS,
      workflowExecutions: [],
    });

    expect(res.hasAnyRecords).toBe(true);
    expect((res.metrics.totalShipments.value ?? 0) > 0).toBe(true);
    expect(res.metrics.fleetUtilization.value).not.toBeNull();
    expect(res.metrics.aiResolutionRate.value).not.toBeNull();
  });
});
