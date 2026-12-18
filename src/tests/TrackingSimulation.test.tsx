import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '@/i18n';
import App from '@/App';
import { DEFAULT_MOCK_WORKSPACES } from '@/data/workspace.mock';
import {
  computeLocationFreshness,
  executeTrackingBusinessTool,
} from '@/services/mockTracking.service';
import { useAuthStore } from '@/stores/auth.store';
import { useCustomersStore } from '@/stores/customers.store';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { useTrackingStore } from '@/stores/tracking.store';
import { useWorkspaceStore } from '@/stores/workspace.store';

function seedAuth(): void {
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

describe('Task 13 — Simulation Engine, Freshness Thresholds, Alert Resolution, Reduced Motion & Voice AI Location Tools', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useOnboardingStore.getState().resetOnboarding();
    useCustomersStore.getState().resetCustomersStore();
    useTrackingStore.getState().resetTrackingStore();
    useWorkspaceStore.setState({
      activeWorkspaceId: DEFAULT_MOCK_WORKSPACES[0].id,
      workspaces: [...DEFAULT_MOCK_WORKSPACES],
    });
    seedAuth();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('triggers deterministic scenario transitions and configures location freshness thresholds without overwriting offline units', async () => {
    const user = userEvent.setup();

    expect(computeLocationFreshness(5, 'Moving', 10, 30)).toBe('Recent update');
    expect(computeLocationFreshness(14, 'Moving', 10, 30)).toBe('Delayed update');
    expect(computeLocationFreshness(35, 'Idle', 10, 30)).toBe('Stale location');
    expect(computeLocationFreshness(5, 'Offline', 10, 30)).toBe('Offline');

    render(
      <MemoryRouter initialEntries={['/app/tracking/alerts']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole(
        'heading',
        { name: /Location Alerts & Freshness Rules/i },
        { timeout: 5000 },
      ),
    ).toBeInTheDocument();

    // Update freshness thresholds
    const delayedInput = screen.getByLabelText(/Delayed Update Threshold/i);
    await user.clear(delayedInput);
    await user.type(delayedInput, '3');
    await user.click(screen.getByRole('button', { name: /Apply Thresholds/i }));

    expect(await screen.findByText(/Updated freshness classification/i)).toBeInTheDocument();
    expect(
      useTrackingStore.getState().locations.find((l) => l.vehicleId === 'veh-tn09')?.freshness,
    ).toBe('Delayed update');
    expect(
      useTrackingStore.getState().locations.find((l) => l.vehicleId === 'veh-ap28')?.freshness,
    ).toBe('Offline');

    // Require confirmation dialog before resolving alert
    const resolveButtons = screen.getAllByRole('button', { name: /Resolve alert/i });
    await user.click(resolveButtons[0]);
    expect(screen.getByText(/Confirm Alert Resolution/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Confirm Resolution/i }));

    await waitFor(() => {
      expect(screen.queryByText(/Confirm Alert Resolution/i)).not.toBeInTheDocument();
    });
  });

  it('starts, pauses, switches scenario, and resets tracking simulation controls while executing mock Voice AI location tools safely', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/app/tracking']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Live Fleet Tracking/i }, { timeout: 5000 }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Start Simulation/i }));
    expect(useTrackingStore.getState().simulation.status).toBe('running');

    await user.selectOptions(
      screen.getByLabelText(/Trigger simulated tracking scenario/i),
      'route_deviation',
    );
    expect(
      useTrackingStore
        .getState()
        .alerts.some((a) => a.category === 'Route deviation' && a.workspaceId === 'ws-primary'),
    ).toBe(true);

    await user.click(screen.getByRole('button', { name: /Pause Simulation/i }));
    expect(useTrackingStore.getState().simulation.status).toBe('paused');

    await user.click(screen.getByRole('button', { name: /Reset tracking simulation/i }));
    expect(useTrackingStore.getState().simulation.status).toBe('idle');

    // Verify Voice AI location tools execute deterministically and return Proposed requiring human approval
    const storeState = useTrackingStore.getState();
    const warehouses = useCustomersStore.getState().warehouses;

    const locResult = executeTrackingBusinessTool(
      'get_vehicle_location',
      { vehicleReg: 'KA-01-FB-2041' },
      { ...storeState, warehouses },
    );
    expect(locResult.ok).toBe(true);
    expect(locResult.simulated).toBe(true);
    expect(locResult.message).toContain('NH-44 near Salem Toll');

    const lastKnown = executeTrackingBusinessTool(
      'get_last_known_location',
      { vehicleReg: 'AP-28-TR-3310' },
      { ...storeState, warehouses },
    );
    expect(lastKnown.ok).toBe(true);
    expect(lastKnown.message).toContain('Shamshabad Workshop Bay 3');

    const depotResult = executeTrackingBusinessTool(
      'get_nearest_approved_depot',
      { region: 'Tamil Nadu' },
      { ...storeState, warehouses },
    );
    expect(depotResult.ok).toBe(true);

    const incidentProposal = executeTrackingBusinessTool(
      'prepare_location_incident',
      { vehicleReg: 'KA-01-FB-2041', reason: 'Simulated halt exceeded threshold' },
      { ...storeState, warehouses },
    );
    expect(incidentProposal.ok).toBe(true);
    expect(incidentProposal.data.status).toBe('Proposed');
    expect(incidentProposal.data.requiresHumanApproval).toBe(true);
  });

  it('respects prefers-reduced-motion by disabling map urgent pulse animations', async () => {
    const matchMediaSpy = vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    const { container } = render(
      <MemoryRouter initialEntries={['/app/tracking']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Live Fleet Tracking/i }, { timeout: 5000 }),
    ).toBeInTheDocument();
    expect(container.querySelector('.animate-ping')).toBeNull();

    matchMediaSpy.mockRestore();
  });
});
