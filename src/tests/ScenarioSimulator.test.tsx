import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import '@/i18n';
import App from '@/App';
import { DEFAULT_COST_ASSUMPTION } from '@/data/predictions.mock';
import { calculateOperationalCostEstimate } from '@/services/costEstimation.service';
import { simulateWhatIfScenario } from '@/services/mockPrediction.service';
import { useAnalyticsStore } from '@/stores/analytics.store';
import { useAuthStore } from '@/stores/auth.store';
import { useFleetStore } from '@/stores/fleet.store';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { usePredictionsStore } from '@/stores/predictions.store';
import { useShipmentsStore } from '@/stores/shipments.store';
import { useWorkspaceStore } from '@/stores/workspace.store';

function seedAnalystAuth(): void {
  useAuthStore.getState().signInSimulated({
    fullName: 'Aravindhan R.',
    workEmail: 'aravindhan@fleetvoice-demo.example',
    role: 'Organization Owner',
  });
  useOnboardingStore.getState().setCompanyProfile(
    {
      companyName: 'Southern Freight Logistics',
      workspaceName: 'South Corridor Operations',
      workspaceSlug: 'southern-freight-ops',
      industryType: 'Fleet operator',
      country: 'India',
      state: 'Tamil Nadu',
      city: 'Chennai',
      timeZone: 'Asia/Kolkata (IST, UTC+05:30)',
      companySize: '51–200 employees',
    },
    true,
  );
  useOnboardingStore.getState().completeOnboarding();
}

describe('Task 18 — What-If Scenario Isolation & Operational Cost Estimation Formulas', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useOnboardingStore.getState().resetOnboarding();
    useAnalyticsStore.getState().resetAnalyticsStore();
    usePredictionsStore.getState().resetPredictionsStore();
    useShipmentsStore.getState().resetShipmentsStore();
    useFleetStore.getState().resetFleetStore();
    useWorkspaceStore.getState().setActiveWorkspace('ws-primary');
    seedAnalystAuth();
  });

  it('adjusts What-If Simulator inputs interactively while keeping live shipment & fleet stores unmodified', async () => {
    const shipmentsSnapshotBefore = JSON.stringify(useShipmentsStore.getState().shipments);
    const fleetSnapshotBefore = JSON.stringify(useFleetStore.getState().vehicles);

    render(
      <MemoryRouter initialEntries={['/app/predictions/forecasts']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByText(/Interactive What-If Operational Scenario Simulator/i),
    ).toBeInTheDocument();

    const waitSlider = screen.getByLabelText(/Additional Warehouse Wait/i);
    fireEvent.change(waitSlider, { target: { value: '90' } });

    const outcome = simulateWhatIfScenario(usePredictionsStore.getState().scenarioConfig);
    expect(outcome.estimatedAvgDeliveryDelayMinutes).toBeGreaterThan(40);

    // Live operational stores MUST remain untouched
    expect(JSON.stringify(useShipmentsStore.getState().shipments)).toBe(shipmentsSnapshotBefore);
    expect(JSON.stringify(useFleetStore.getState().vehicles)).toBe(fleetSnapshotBefore);
  });

  it('computes transparent monthly & annual cost estimates and updates currency dynamically', async () => {
    const user = userEvent.setup();

    const baselineEst = calculateOperationalCostEstimate(DEFAULT_COST_ASSUMPTION, {
      openIncidentsCount: 2,
      totalWarehouseWaitingMinutes: 86,
      maintenanceOrBreakdownCount: 2,
    });
    expect(baselineEst.annualEstimatedSavings).toBe(baselineEst.monthlyEstimatedSavings * 12);

    render(
      <MemoryRouter initialEntries={['/app/analytics/costs']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Operational Cost & Efficiency Estimator/i }),
    ).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/Currency preference/i), 'USD');
    expect(screen.getAllByText(/\$/).length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText(/NOT verified accounting figures/i)).toBeInTheDocument();
  });
});
