import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import '@/i18n';
import App from '@/App';
import { useApprovalsStore } from '@/stores/approvals.store';
import { useAuthStore } from '@/stores/auth.store';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { usePredictionsStore } from '@/stores/predictions.store';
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

describe('Task 18 — Predictive AI Hub, Shipment Risk Explainability, Recommendations, Forecasts & Model Registry', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useOnboardingStore.getState().resetOnboarding();
    usePredictionsStore.getState().resetPredictionsStore();
    useApprovalsStore.getState().resetApprovalsStore();
    useWorkspaceStore.getState().setActiveWorkspace('ws-primary');
    seedAnalystAuth();
  });

  it('displays explicit simulation banner on Predictive Hub and rule-based explainability on SHP-4812 detail', async () => {
    render(
      <MemoryRouter initialEntries={['/app/predictions/shipments/SHP-4812']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Delay Risk Breakdown — SHP-4812/i }),
    ).toBeInTheDocument();

    expect(screen.getByText(/Transparent Risk Explainability & Limitations/i)).toBeInTheDocument();
    expect(screen.getByText(/Existing vehicle breakdown incident/i)).toBeInTheDocument();
    expect(screen.getByText(/does not claim SHAP or LIME explanations/i)).toBeInTheDocument();
  });

  it('queues accepted AI recommendations into the Approval Center rather than auto-executing', async () => {
    const user = userEvent.setup();
    const initialApprovalCount = useApprovalsStore.getState().requests.length;

    render(
      <MemoryRouter initialEntries={['/app/predictions/recommendations']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /AI Recommendation Center/i }),
    ).toBeInTheDocument();

    const acceptButtons = screen.getAllByRole('button', { name: /Accept & Queue Approval/i });
    await user.click(acceptButtons[0]);

    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /Send to Approval Queue/i }));

    expect(await screen.findByText(/human sign-off remains required/i)).toBeInTheDocument();
    expect(useApprovalsStore.getState().requests.length).toBe(initialApprovalCount + 1);
    expect(useApprovalsStore.getState().requests[0]?.status).toBe('Pending');
  });

  it('renders Not Evaluated metrics across Planned Models and human-inspection disclaimer in Maintenance Preview', async () => {
    render(
      <MemoryRouter initialEntries={['/app/predictions/models']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', {
        name: /Predictive Model Registry & Evaluation Preview/i,
      }),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/Not Evaluated/i).length).toBeGreaterThanOrEqual(4);
    expect(
      screen.getByText(/No actual Random Forest, XGBoost, PyTorch, or TensorFlow models/i),
    ).toBeInTheDocument();
  });

  it('renders Operational Forecasting horizons cleanly on Forecasts page', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/app/predictions/forecasts']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Operational Forecasting & What-If Simulator/i }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Next 30 days/i }));
    expect(screen.getByText(/30-Day Simulated Projection/i)).toBeInTheDocument();
  });
});
