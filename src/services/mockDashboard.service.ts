import type { AIActivityEvent, DateRangeFilter } from '@/types/dashboard.types';
import type { ControlTowerIncident } from '@/types/incident.types';
import type { ControlTowerVehicle, VehicleStatus } from '@/types/fleet.types';
import type { ControlTowerShipment } from '@/types/shipment.types';
import type { VoiceConversationRecord } from '@/types/conversation.types';
import { MOCK_CONTROL_TOWER_CONVERSATIONS } from '@/data/conversations.mock';
import { MOCK_AI_ACTIVITY_FEED, MOCK_APPROVAL_REQUESTS } from '@/data/dashboard.mock';
import { MOCK_CONTROL_TOWER_VEHICLES } from '@/data/fleet.mock';
import { MOCK_CONTROL_TOWER_INCIDENTS } from '@/data/incidents.mock';
import { MOCK_CONTROL_TOWER_SHIPMENTS } from '@/data/shipments.mock';

export interface DashboardSeedSnapshot {
  vehicles: ControlTowerVehicle[];
  shipments: ControlTowerShipment[];
  incidents: ControlTowerIncident[];
  conversations: VoiceConversationRecord[];
  aiActivities: AIActivityEvent[];
  approvals: ReturnType<typeof cloneApprovals>;
}

function cloneApprovals() {
  return MOCK_APPROVAL_REQUESTS.map((item) => ({ ...item }));
}

export function createSeededDashboardState(): DashboardSeedSnapshot {
  return {
    vehicles: MOCK_CONTROL_TOWER_VEHICLES.map((v) => ({ ...v })),
    shipments: MOCK_CONTROL_TOWER_SHIPMENTS.map((s) => ({ ...s })),
    incidents: MOCK_CONTROL_TOWER_INCIDENTS.map((i) => ({ ...i })),
    conversations: MOCK_CONTROL_TOWER_CONVERSATIONS.map((c) => ({
      ...c,
      simulatedActions: [...c.simulatedActions],
      transcript: c.transcript.map((t) => ({ ...t })),
    })),
    aiActivities: MOCK_AI_ACTIVITY_FEED.map((a) => ({ ...a })),
    approvals: cloneApprovals(),
  };
}

export function getDateRangeMultiplier(range: DateRangeFilter): {
  volumeFactor: number;
  dayBuckets: ReadonlyArray<VoiceConversationRecord['dayBucket']>;
} {
  switch (range) {
    case 'Today':
      return { volumeFactor: 1, dayBuckets: ['Today'] };
    case 'Yesterday':
      return { volumeFactor: 1, dayBuckets: ['Yesterday'] };
    case 'Last 7 days':
      return { volumeFactor: 6, dayBuckets: ['Today', 'Yesterday', 'Earlier 7d'] };
    case 'Last 30 days':
      return { volumeFactor: 24, dayBuckets: ['Today', 'Yesterday', 'Earlier 7d', 'Earlier 30d'] };
    case 'Custom range':
      return { volumeFactor: 4, dayBuckets: ['Today', 'Yesterday', 'Earlier 7d'] };
  }
}

export interface SimulationStepDelta {
  vehicleUpdates: Array<{ id: string; dx: number; dy: number; status?: VehicleStatus }>;
  newActivity?: AIActivityEvent;
  newIncident?: ControlTowerIncident;
}

/**
 * Deterministic seeded step generator for frontend simulation preview.
 * Does NOT make network requests, WebSocket calls, or real AI actions.
 */
export const mockDashboardService = {
  computeStepDelta(workspaceId: string, tick: number): SimulationStepDelta {
    const vehicleDeltas: SimulationStepDelta['vehicleUpdates'] = [];

    if (workspaceId === 'ws-primary') {
      const toggle = tick % 2 === 0;
      vehicleDeltas.push(
        { id: 'veh-ka05', dx: toggle ? 6 : -6, dy: toggle ? 5 : -5 },
        { id: 'veh-kl07', dx: toggle ? -5 : 5, dy: toggle ? 4 : -4 },
      );

      if (tick % 3 === 1) {
        vehicleDeltas.push({ id: 'veh-tn37', dx: 4, dy: -2, status: 'In transit' });
      }
    }

    const simulatedEvents: AIActivityEvent[] = [
      {
        id: `sim-act-${workspaceId}-${tick}`,
        workspaceId,
        region: 'Karnataka & South',
        voiceAgent: 'FleetVoice Check-In Agent',
        actionType: 'Driver check-in scheduled',
        relatedEntity:
          workspaceId === 'ws-primary'
            ? 'KA-05-LG-4112 · SHP-4824'
            : workspaceId === 'ws-west-freight'
              ? 'MH-14-DL-6620 · SHP-7108'
              : 'KA-19-CC-1904 · SHP-8801',
        timestamp: 'Just now (Simulated)',
        status: 'Proposed',
        requiresApproval: false,
        operationalSummary:
          'Prepared corridor checkpoint verification call for active highway segment.',
        executionResult: 'Proposed simulation event queued (not executed on live telephony).',
      },
      {
        id: `sim-act-${workspaceId}-eta-${tick}`,
        workspaceId,
        region: 'Tamil Nadu',
        voiceAgent: 'FleetVoice ETA Coordinator',
        actionType: 'Customer ETA advisory drafted',
        relatedEntity: 'SHP-4819 · TN-09-TR-8840',
        timestamp: 'Just now (Simulated)',
        status: 'Awaiting approval',
        requiresApproval: true,
        operationalSummary:
          'Drafted follow-up Gate 3 arrival advisory after corridor speed sample.',
        executionResult: 'Awaiting dispatcher confirmation before notifying external contact.',
      },
    ];

    const newActivity = simulatedEvents[tick % simulatedEvents.length];

    let newIncident: ControlTowerIncident | undefined;
    if (tick === 2 && workspaceId === 'ws-primary') {
      newIncident = {
        id: `INC-SIM-${tick}`,
        workspaceId: 'ws-primary',
        category: 'Shipment delay',
        vehicleRef: 'KL-07-CD-1190',
        shipmentRef: 'SHP-4827',
        region: 'Kerala',
        assignedOperator: 'Unassigned',
        reportedTime: 'Just now (Simulated)',
        reportedMinutesAgo: 1,
        resolutionMinutes: null,
        severity: 'Low',
        status: 'Open',
        recommendedNextAction: 'Verify Palakkad checkpost queue time via Kannada/English call.',
        summary: 'Simulated border checkpost queue delay (+15m) detected on corridor.',
      };
    }

    return {
      vehicleUpdates: vehicleDeltas,
      newActivity,
      newIncident,
    };
  },
};
