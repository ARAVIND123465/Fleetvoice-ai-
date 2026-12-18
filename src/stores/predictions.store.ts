import { create } from 'zustand';
import { INITIAL_MODEL_REGISTRY } from '@/data/modelRegistry.mock';
import { DEFAULT_SCENARIO_CONFIG } from '@/data/predictions.mock';
import { INITIAL_RECOMMENDATIONS } from '@/data/recommendations.mock';
import type { ModelRegistryEntry } from '@/types/model.types';
import type {
  ForecastCategory,
  ForecastHorizonDays,
  OperationalRecommendation,
  RecommendationStatus,
  ScenarioConfiguration,
} from '@/types/prediction.types';
import { useApprovalsStore } from './approvals.store';

function cloneRecommendations(): OperationalRecommendation[] {
  return INITIAL_RECOMMENDATIONS.map((r) => ({
    ...r,
    supportingEvidence: [...r.supportingEvidence],
  }));
}

function cloneModels(): ModelRegistryEntry[] {
  return INITIAL_MODEL_REGISTRY.map((m) => ({
    ...m,
    expectedInputFeatures: [...m.expectedInputFeatures],
    evaluation: {
      ...m.evaluation,
      classificationMetrics: { ...m.evaluation.classificationMetrics },
      regressionMetrics: { ...m.evaluation.regressionMetrics },
      forecastingMetrics: { ...m.evaluation.forecastingMetrics },
      illustrativeLayoutSamples: [...m.evaluation.illustrativeLayoutSamples],
    },
  }));
}

export interface PredictionsStoreState {
  recommendations: OperationalRecommendation[];
  models: ModelRegistryEntry[];
  forecastCategory: ForecastCategory;
  forecastHorizonDays: ForecastHorizonDays;
  scenarioConfig: ScenarioConfiguration;

  setForecastCategory: (cat: ForecastCategory) => void;
  setForecastHorizon: (days: ForecastHorizonDays) => void;
  updateScenarioConfig: (patch: Partial<ScenarioConfiguration>) => void;
  resetScenarioConfig: () => void;

  reviewRecommendation: (params: {
    recommendationId: string;
    status: Exclude<RecommendationStatus, 'Accepted for planning'>;
    note: string;
  }) => void;

  acceptRecommendationToApprovalQueue: (params: {
    recommendationId: string;
    actorName: string;
    note: string;
  }) => { ok: boolean; approvalId?: string };

  resetPredictionsStore: () => void;
}

export const usePredictionsStore = create<PredictionsStoreState>((set, get) => ({
  recommendations: cloneRecommendations(),
  models: cloneModels(),
  forecastCategory: 'Shipment volume',
  forecastHorizonDays: 14,
  scenarioConfig: { ...DEFAULT_SCENARIO_CONFIG },

  setForecastCategory: (forecastCategory) => set({ forecastCategory }),
  setForecastHorizon: (forecastHorizonDays) => set({ forecastHorizonDays }),

  updateScenarioConfig: (patch) =>
    set((state) => ({
      scenarioConfig: { ...state.scenarioConfig, ...patch },
    })),

  resetScenarioConfig: () => set({ scenarioConfig: { ...DEFAULT_SCENARIO_CONFIG } }),

  reviewRecommendation: ({ recommendationId, status, note }) =>
    set((state) => ({
      recommendations: state.recommendations.map((rec) =>
        rec.id === recommendationId ? { ...rec, status, operatorDecisionNote: note } : rec,
      ),
    })),

  acceptRecommendationToApprovalQueue: ({ recommendationId, actorName, note }) => {
    const target = get().recommendations.find((r) => r.id === recommendationId);
    if (!target) return { ok: false };

    // Accepting NEVER auto-executes business actions — always routes through human Approval Center!
    const createdApproval = useApprovalsStore.getState().createApprovalRequest(target.workspaceId, {
      region: 'Tamil Nadu',
      category: 'Sensitive operational action',
      title: `Planned Review: ${target.title}`,
      description: `${target.description} | Planner Note: ${note}`,
      relatedIncidentId:
        target.relatedEntityType === 'Incident' ? target.relatedEntityId : 'INC-904',
      relatedShipmentId: target.relatedEntityType === 'Shipment' ? target.relatedEntityId : null,
      relatedRecoveryPlanId: null,
      relatedConversationId: null,
      requestedAction: `Review and approve recommendation ${target.id} (${target.category})`,
      businessJustification: target.expectedOperationalBenefit,
      supportingRecords: target.supportingEvidence,
      requestedBy: actorName,
      assignedApprover: 'Operations Manager',
      allowedApproverRoles: [
        'Organization Owner',
        'Organization Admin',
        'Operations Manager',
        'Dispatcher',
      ],
      requestedTimestamp: 'Just now (From Predictive AI Center)',
      deadlineTimestamp: 'Today, 18:00 IST',
      remainingMinutesToDeadline: 90,
      estimatedCostInr: null,
      priority: target.priority,
      operationalImpact: target.expectedOperationalBenefit,
      risksAndDependencies: [
        'Generated from simulated AI recommendation; requires mandatory human authorization before execution.',
      ],
    });

    set((state) => ({
      recommendations: state.recommendations.map((rec) =>
        rec.id === recommendationId
          ? {
              ...rec,
              status: 'Accepted for planning',
              linkedApprovalId: createdApproval.id,
              operatorDecisionNote: note,
            }
          : rec,
      ),
    }));

    return { ok: true, approvalId: createdApproval.id };
  },

  resetPredictionsStore: () =>
    set({
      recommendations: cloneRecommendations(),
      models: cloneModels(),
      forecastCategory: 'Shipment volume',
      forecastHorizonDays: 14,
      scenarioConfig: { ...DEFAULT_SCENARIO_CONFIG },
    }),
}));
