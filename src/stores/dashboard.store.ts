import { create } from 'zustand';
import { createSeededDashboardState, mockDashboardService } from '@/services/mockDashboard.service';
import type {
  AIActivityEvent,
  ApprovalRequestItem,
  DateRangeFilter,
  SimulationStatus,
} from '@/types/dashboard.types';
import type { ControlTowerIncident } from '@/types/incident.types';
import type { ControlTowerVehicle, OperationalRegion } from '@/types/fleet.types';
import type { ControlTowerShipment } from '@/types/shipment.types';
import type { VoiceConversationRecord } from '@/types/conversation.types';

/**
 * NOTE: Control Tower state store uses seeded, workspace-scoped mock data.
 * Simulated simulation ticks, incident acknowledgements, and approvals do NOT
 * execute real backend mutations, telephony calls, or dispatch workflows.
 */
export interface DashboardStoreState {
  dateRange: DateRangeFilter;
  customStartDate: string;
  customEndDate: string;
  regionFilter: OperationalRegion;
  selectedVehicleId: string | null;
  selectedIncidentId: string | null;
  selectedConversationId: string | null;
  selectedShipmentId: string | null;
  simulationStatus: SimulationStatus;
  simulationTick: number;
  isRefreshing: boolean;
  errorMessage: string | null;
  lastUpdatedLabel: string;

  vehicles: ControlTowerVehicle[];
  shipments: ControlTowerShipment[];
  incidents: ControlTowerIncident[];
  conversations: VoiceConversationRecord[];
  aiActivities: AIActivityEvent[];
  approvals: ApprovalRequestItem[];

  setDateRange: (range: DateRangeFilter) => void;
  setCustomDateBounds: (start: string, end: string) => void;
  setRegionFilter: (region: OperationalRegion) => void;
  selectVehicle: (id: string | null) => void;
  selectIncident: (id: string | null) => void;
  selectConversation: (id: string | null) => void;
  selectShipment: (id: string | null) => void;
  clearSelections: () => void;

  startSimulation: () => void;
  pauseSimulation: () => void;
  resetSimulation: () => void;
  refreshDashboard: () => void;
  advanceSimulationTick: (workspaceId: string) => void;

  acknowledgeIncident: (incidentId: string, operatorName: string) => void;
  assignIncidentOperator: (incidentId: string, operatorName: string) => void;
  decideApproval: (
    approvalId: string,
    decision: 'Approved' | 'Rejected',
    decidedBy: string,
  ) => void;
  setErrorMessage: (message: string | null) => void;
}

function formatCurrentTimeLabel(): string {
  return new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

const initialSeed = createSeededDashboardState();

export const useDashboardStore = create<DashboardStoreState>((set, get) => ({
  dateRange: 'Today',
  customStartDate: '2026-12-01',
  customEndDate: '2026-12-16',
  regionFilter: 'All Regions',
  selectedVehicleId: 'veh-ka01',
  selectedIncidentId: null,
  selectedConversationId: null,
  selectedShipmentId: null,
  simulationStatus: 'idle',
  simulationTick: 0,
  isRefreshing: false,
  errorMessage: null,
  lastUpdatedLabel: 'Seeded snapshot',

  vehicles: initialSeed.vehicles,
  shipments: initialSeed.shipments,
  incidents: initialSeed.incidents,
  conversations: initialSeed.conversations,
  aiActivities: initialSeed.aiActivities,
  approvals: initialSeed.approvals,

  setDateRange: (dateRange) => set({ dateRange }),
  setCustomDateBounds: (customStartDate, customEndDate) => set({ customStartDate, customEndDate }),
  setRegionFilter: (regionFilter) => set({ regionFilter }),

  selectVehicle: (selectedVehicleId) => set({ selectedVehicleId }),
  selectIncident: (selectedIncidentId) => set({ selectedIncidentId }),
  selectConversation: (selectedConversationId) => set({ selectedConversationId }),
  selectShipment: (selectedShipmentId) => set({ selectedShipmentId }),
  clearSelections: () =>
    set({
      selectedVehicleId: null,
      selectedIncidentId: null,
      selectedConversationId: null,
      selectedShipmentId: null,
    }),

  startSimulation: () => set({ simulationStatus: 'running' }),
  pauseSimulation: () => set({ simulationStatus: 'paused' }),

  resetSimulation: () => {
    const fresh = createSeededDashboardState();
    set({
      ...fresh,
      dateRange: 'Today',
      regionFilter: 'All Regions',
      selectedVehicleId: 'veh-ka01',
      selectedIncidentId: null,
      selectedConversationId: null,
      selectedShipmentId: null,
      simulationStatus: 'idle',
      simulationTick: 0,
      isRefreshing: false,
      errorMessage: null,
      lastUpdatedLabel: 'Reset to baseline snapshot',
    });
  },

  refreshDashboard: () => {
    set({ isRefreshing: true, errorMessage: null });
    window.setTimeout(() => {
      set({
        isRefreshing: false,
        lastUpdatedLabel: `Updated ${formatCurrentTimeLabel()} (Simulated)`,
      });
    }, 180);
  },

  advanceSimulationTick: (workspaceId) => {
    const nextTick = get().simulationTick + 1;
    const delta = mockDashboardService.computeStepDelta(workspaceId, nextTick);

    set((state) => {
      const updateMap = new Map(delta.vehicleUpdates.map((u) => [u.id, u]));
      const nextVehicles = state.vehicles.map((veh) => {
        const patch = updateMap.get(veh.id);
        if (!patch) return veh;
        return {
          ...veh,
          x: Math.max(80, Math.min(440, veh.x + patch.dx)),
          y: Math.max(40, Math.min(355, veh.y + patch.dy)),
          status: patch.status ?? veh.status,
          lastUpdate: 'Just now (Simulated)',
        };
      });

      const nextConversations = state.conversations.map((conv) => {
        if (
          conv.workspaceId === workspaceId &&
          (conv.status === 'Connected' ||
            conv.status === 'In progress' ||
            conv.status === 'Ringing')
        ) {
          return {
            ...conv,
            status: conv.status === 'Ringing' ? ('Connected' as const) : conv.status,
            durationSec: conv.durationSec + 6,
          };
        }
        return conv;
      });

      const nextActivities = delta.newActivity
        ? [delta.newActivity, ...state.aiActivities].slice(0, 14)
        : state.aiActivities;

      const nextIncidents =
        delta.newIncident && !state.incidents.some((inc) => inc.id === delta.newIncident?.id)
          ? [delta.newIncident, ...state.incidents]
          : state.incidents;

      return {
        simulationTick: nextTick,
        vehicles: nextVehicles,
        conversations: nextConversations,
        aiActivities: nextActivities,
        incidents: nextIncidents,
        lastUpdatedLabel: `Simulated tick #${nextTick} · ${formatCurrentTimeLabel()}`,
      };
    });
  },

  acknowledgeIncident: (incidentId, operatorName) => {
    set((state) => ({
      incidents: state.incidents.map((inc) =>
        inc.id === incidentId
          ? {
              ...inc,
              status: inc.status === 'Open' ? 'Acknowledged' : inc.status,
              assignedOperator:
                inc.assignedOperator === 'Unassigned' ? operatorName : inc.assignedOperator,
            }
          : inc,
      ),
      lastUpdatedLabel: `Incident ${incidentId} acknowledged (Simulated)`,
    }));
  },

  assignIncidentOperator: (incidentId, operatorName) => {
    set((state) => ({
      incidents: state.incidents.map((inc) =>
        inc.id === incidentId ? { ...inc, assignedOperator: operatorName } : inc,
      ),
      lastUpdatedLabel: `Operator updated on ${incidentId} (Simulated)`,
    }));
  },

  decideApproval: (approvalId, decision, decidedBy) => {
    set((state) => {
      const target = state.approvals.find((item) => item.id === approvalId);
      const nextApprovals = state.approvals.map((item) =>
        item.id === approvalId ? { ...item, decisionStatus: decision, decidedBy } : item,
      );

      const nextIncidents = target
        ? state.incidents.map((inc) => {
            if (inc.id !== target.relatedIncidentId) return inc;
            return {
              ...inc,
              status:
                decision === 'Approved'
                  ? ('In Recovery' as const)
                  : inc.status === 'Open'
                    ? ('Acknowledged' as const)
                    : inc.status,
            };
          })
        : state.incidents;

      const decisionEvent: AIActivityEvent | null = target
        ? {
            id: `act-dec-${approvalId}-${Date.now()}`,
            workspaceId: target.workspaceId,
            region: target.region,
            voiceAgent: target.requestingAgent,
            actionType:
              decision === 'Approved'
                ? 'Human approval recorded (Simulated)'
                : 'Proposal rejected by operator (Simulated)',
            relatedEntity: `${approvalId} · ${target.relatedIncidentId}`,
            timestamp: 'Just now (Simulated)',
            status: decision === 'Approved' ? 'Completed' : 'Failed',
            requiresApproval: true,
            operationalSummary: `${decision} "${target.requestTitle}" as ${decidedBy}.`,
            executionResult:
              decision === 'Approved'
                ? 'Simulated recovery state transitioned to In Recovery.'
                : 'Proposal cancelled without external dispatch.',
          }
        : null;

      return {
        approvals: nextApprovals,
        incidents: nextIncidents,
        aiActivities: decisionEvent
          ? [decisionEvent, ...state.aiActivities].slice(0, 14)
          : state.aiActivities,
        lastUpdatedLabel: `${approvalId} marked ${decision} (Simulated)`,
      };
    });
  },

  setErrorMessage: (errorMessage) => set({ errorMessage }),
}));
