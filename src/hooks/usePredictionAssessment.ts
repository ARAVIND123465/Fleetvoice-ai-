import { useMemo } from 'react';
import { getDeterministicForecast } from '@/services/mockForecast.service';
import {
  assessFleetMaintenancePriority,
  assessShipmentsDelayRisk,
  assessWarehouseCongestion,
  simulateWhatIfScenario,
} from '@/services/mockPrediction.service';
import { useCustomersStore } from '@/stores/customers.store';
import { useFleetStore } from '@/stores/fleet.store';
import { useIncidentsStore } from '@/stores/incidents.store';
import { usePredictionsStore } from '@/stores/predictions.store';
import { useShipmentsStore } from '@/stores/shipments.store';
import { useTrackingStore } from '@/stores/tracking.store';
import { useWorkspaceStore } from '@/stores/workspace.store';

export function usePredictionAssessment(shipmentId?: string) {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const shipments = useShipmentsStore((s) => s.shipments);
  const vehicles = useFleetStore((s) => s.vehicles);
  const maintenance = useFleetStore((s) => s.maintenance);
  const locations = useTrackingStore((s) => s.locations);
  const warehouseQueue = useTrackingStore((s) => s.warehouseQueue);
  const warehouses = useCustomersStore((s) => s.warehouses);
  const incidents = useIncidentsStore((s) => s.incidents);

  const recommendations = usePredictionsStore((s) => s.recommendations);
  const models = usePredictionsStore((s) => s.models);
  const forecastCategory = usePredictionsStore((s) => s.forecastCategory);
  const forecastHorizonDays = usePredictionsStore((s) => s.forecastHorizonDays);
  const scenarioConfig = usePredictionsStore((s) => s.scenarioConfig);

  const setForecastCategory = usePredictionsStore((s) => s.setForecastCategory);
  const setForecastHorizon = usePredictionsStore((s) => s.setForecastHorizon);
  const updateScenarioConfig = usePredictionsStore((s) => s.updateScenarioConfig);
  const resetScenarioConfig = usePredictionsStore((s) => s.resetScenarioConfig);
  const reviewRecommendation = usePredictionsStore((s) => s.reviewRecommendation);
  const acceptRecommendationToApprovalQueue = usePredictionsStore(
    (s) => s.acceptRecommendationToApprovalQueue,
  );

  const shipmentRisks = useMemo(
    () =>
      assessShipmentsDelayRisk({
        workspaceId: activeWorkspace.id,
        shipments,
        vehicles,
        locations,
        incidents,
        warehouseQueue,
      }),
    [activeWorkspace.id, shipments, vehicles, locations, incidents, warehouseQueue],
  );

  const selectedShipmentRisk = useMemo(
    () => (shipmentId ? (shipmentRisks.find((r) => r.shipmentId === shipmentId) ?? null) : null),
    [shipmentRisks, shipmentId],
  );

  const maintenanceAssessments = useMemo(
    () =>
      assessFleetMaintenancePriority({
        workspaceId: activeWorkspace.id,
        vehicles,
        maintenance,
        incidents,
      }),
    [activeWorkspace.id, vehicles, maintenance, incidents],
  );

  const warehouseAssessments = useMemo(
    () =>
      assessWarehouseCongestion({
        workspaceId: activeWorkspace.id,
        warehouses,
        warehouseQueue,
        incidents,
      }),
    [activeWorkspace.id, warehouses, warehouseQueue, incidents],
  );

  const workspaceRecommendations = useMemo(
    () => recommendations.filter((r) => r.workspaceId === activeWorkspace.id),
    [recommendations, activeWorkspace.id],
  );

  const forecastSeries = useMemo(
    () => getDeterministicForecast(activeWorkspace.id, forecastCategory, forecastHorizonDays),
    [activeWorkspace.id, forecastCategory, forecastHorizonDays],
  );

  const scenarioOutcome = useMemo(() => simulateWhatIfScenario(scenarioConfig), [scenarioConfig]);

  return {
    activeWorkspace,
    shipmentRisks,
    selectedShipmentRisk,
    maintenanceAssessments,
    warehouseAssessments,
    workspaceRecommendations,
    models,
    forecastCategory,
    forecastHorizonDays,
    forecastSeries,
    scenarioConfig,
    scenarioOutcome,
    setForecastCategory,
    setForecastHorizon,
    updateScenarioConfig,
    resetScenarioConfig,
    reviewRecommendation,
    acceptRecommendationToApprovalQueue,
  };
}
