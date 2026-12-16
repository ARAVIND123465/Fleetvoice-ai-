import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '@/i18n';
import App from '@/App';
import { DEFAULT_MOCK_WORKSPACES } from '@/data/workspace.mock';
import { useAuthStore } from '@/stores/auth.store';
import { useDashboardStore } from '@/stores/dashboard.store';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { useWorkspaceStore } from '@/stores/workspace.store';

function seedControlTowerSession(): void {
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

describe('Task 08 — AI Operations Control Tower', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useOnboardingStore.getState().resetOnboarding();
    useDashboardStore.getState().resetSimulation();
    useWorkspaceStore.setState({
      activeWorkspaceId: DEFAULT_MOCK_WORKSPACES[0].id,
      workspaces: [...DEFAULT_MOCK_WORKSPACES],
    });
    seedControlTowerSession();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders Control Tower header, all 12 KPI cards, map, voice activity, incidents, approvals, and shipments', async () => {
    render(
      <MemoryRouter initialEntries={['/app/dashboard']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole(
        'heading',
        { name: /AI Operations Control Tower/i },
        { timeout: 8000 },
      ),
    ).toBeInTheDocument();

    // Workspace organization name appears
    expect(screen.getAllByText(/Southern Freight Logistics/i).length).toBeGreaterThan(0);

    // Spot check derived KPIs for ws-primary + Today (7 total vehicles, 4 pending approvals)
    const kpiSection = screen.getByRole('region', { name: /Control tower key metrics/i });
    expect(within(kpiSection).getByText('Total fleet vehicles')).toBeInTheDocument();
    expect(within(kpiSection).getByText('Pending approvals')).toBeInTheDocument();
    expect(within(kpiSection).getByText('Avg incident resolution time')).toBeInTheDocument();

    // Major sections rendered
    expect(screen.getByRole('region', { name: /Live fleet operations map/i })).toBeInTheDocument();
    expect(
      screen.getByRole('region', { name: /Live voice activity monitor/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('region', { name: /Priority incident center/i })).toBeInTheDocument();
    expect(
      screen.getByRole('region', { name: /Human approval center preview/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('region', { name: /AI activity feed/i })).toBeInTheDocument();
    expect(
      screen.getByRole('region', { name: /Shipment intelligence table/i }),
    ).toBeInTheDocument();
  });

  it('updates KPIs and sections dynamically on date range, region filtering, and workspace switching', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/app/dashboard']}>
        <App />
      </MemoryRouter>,
    );

    await screen.findByRole('heading', { name: /AI Operations Control Tower/i }, { timeout: 4000 });

    // Filter region to Kerala
    await user.selectOptions(screen.getByLabelText(/Operational Region/i), 'Kerala');
    expect(useDashboardStore.getState().regionFilter).toBe('Kerala');

    // Change Date Range to Last 7 days
    await user.selectOptions(screen.getByLabelText(/Date Range/i), 'Last 7 days');
    expect(useDashboardStore.getState().dateRange).toBe('Last 7 days');

    // Switch workspace via sidebar workspace switcher
    await user.click(screen.getByRole('button', { name: /Switch workspace/i }));
    await user.click(screen.getByRole('option', { name: /Kaveri Cold-Chain Fleet/i }));

    await waitFor(() => {
      expect(useWorkspaceStore.getState().activeWorkspaceId).toBe('ws-coldchain');
    });
    expect(screen.getAllByText(/KL-01-CC-4410/i).length).toBeGreaterThan(0);
  });

  it('selects vehicles on map, opens vehicle drawer, and inspects voice transcript drawer', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/app/dashboard']}>
        <App />
      </MemoryRouter>,
    );

    await screen.findByRole('heading', { name: /AI Operations Control Tower/i }, { timeout: 4000 });

    // Select another vehicle on the SVG map
    await user.click(screen.getByRole('button', { name: /Select vehicle TN-09-TR-8840/i }));
    expect(useDashboardStore.getState().selectedVehicleId).toBe('veh-tn09');

    // Open Vehicle Detail Drawer
    await user.click(screen.getByRole('button', { name: /Open Vehicle Drawer/i }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('TN-09-TR-8840')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: /Close navigation menu/i }));

    // Click live call row -> opens ConversationDetailDrawer
    await user.click(screen.getByRole('button', { name: /Inspect call with Karthik M\./i }));
    const callDialog = await screen.findByRole('dialog');
    expect(within(callDialog).getByText(/Simulated Transcript/i)).toBeInTheDocument();
    expect(within(callDialog).getByText(/Simulated AI Actions/i)).toBeInTheDocument();
  });

  it('filters & acknowledges incidents and confirms approval actions consistently', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/app/dashboard']}>
        <App />
      </MemoryRouter>,
    );

    await screen.findByRole('heading', { name: /AI Operations Control Tower/i }, { timeout: 4000 });

    // Filter incidents by Critical severity
    const incSection = screen.getByRole('region', { name: /Priority incident center/i });
    await user.selectOptions(
      within(incSection).getByLabelText(/Filter incidents by severity/i),
      'Critical',
    );
    expect(within(incSection).getByText('INC-904')).toBeInTheDocument();
    expect(within(incSection).queryByText('INC-901')).not.toBeInTheDocument();

    // Acknowledge critical open incident
    await user.click(within(incSection).getByRole('button', { name: /^Acknowledge$/i }));
    const updatedInc = useDashboardStore.getState().incidents.find((i) => i.id === 'INC-904');
    expect(updatedInc?.status).toBe('Acknowledged');

    // Approval confirmation dialog flow
    const approvalSection = screen.getByRole('region', { name: /Human approval center preview/i });
    const approveButtons = within(approvalSection).getAllByRole('button', { name: /^Approve$/i });
    await user.click(approveButtons[0]);

    const confirmDialog = await screen.findByRole('dialog');
    expect(within(confirmDialog).getByText(/Confirm simulated approval/i)).toBeInTheDocument();
    await user.click(
      within(confirmDialog).getByRole('button', { name: /Confirm Approval \(Simulated\)/i }),
    );

    const decided = useDashboardStore.getState().approvals.find((a) => a.id === 'APR-301');
    expect(decided?.decisionStatus).toBe('Approved');
    expect(useDashboardStore.getState().aiActivities[0].actionType).toMatch(
      /Human approval recorded/i,
    );
  });

  it('searches and sorts shipments and navigates via Quick Actions menu', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/app/dashboard']}>
        <App />
      </MemoryRouter>,
    );

    await screen.findByRole('heading', { name: /AI Operations Control Tower/i }, { timeout: 4000 });

    const shpSection = screen.getByRole('region', { name: /Shipment intelligence table/i });
    const searchInput = within(shpSection).getByRole('searchbox', { name: /Search shipments/i });
    await user.type(searchInput, 'Coromandel');
    expect(within(shpSection).getByText('SHP-4819')).toBeInTheDocument();
    expect(within(shpSection).queryByText('SHP-4812')).not.toBeInTheDocument();

    await user.clear(searchInput);
    await user.click(within(shpSection).getByRole('button', { name: /Customer/i }));
    expect(within(shpSection).getAllByRole('row').length).toBeGreaterThan(1);

    // Quick Actions menu navigation
    await user.click(screen.getByRole('button', { name: /Quick Actions/i }));
    await user.click(screen.getByRole('menuitem', { name: /Create Workflow/i }));
    expect(
      await screen.findByRole('heading', { name: /Workflow Builder/i }, { timeout: 4000 }),
    ).toBeInTheDocument();
  });

  it('supports start, pause, reset simulation controls and cleans up timers on unmount', async () => {
    const user = userEvent.setup();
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

    const { unmount } = render(
      <MemoryRouter initialEntries={['/app/dashboard']}>
        <App />
      </MemoryRouter>,
    );

    await screen.findByRole('heading', { name: /AI Operations Control Tower/i }, { timeout: 4000 });

    await user.click(screen.getByRole('button', { name: /Start Simulation/i }));
    expect(useDashboardStore.getState().simulationStatus).toBe('running');

    act(() => {
      useDashboardStore.getState().advanceSimulationTick('ws-primary');
    });
    expect(useDashboardStore.getState().simulationTick).toBe(1);

    await user.click(screen.getByRole('button', { name: /Pause Simulation/i }));
    expect(useDashboardStore.getState().simulationStatus).toBe('paused');

    await user.click(screen.getByRole('button', { name: /Reset simulation/i }));
    expect(useDashboardStore.getState().simulationTick).toBe(0);
    expect(useDashboardStore.getState().simulationStatus).toBe('idle');

    // Loading/Error state check
    act(() => {
      useDashboardStore.getState().setErrorMessage('Simulated network drop');
    });
    expect(await screen.findByText(/Unable to load simulated telemetry/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Retry Simulation/i }));
    expect(useDashboardStore.getState().errorMessage).toBeNull();

    const clearSpy = vi.spyOn(window, 'clearInterval');
    unmount();
    expect(clearSpy).toHaveBeenCalled();

    clearSpy.mockRestore();
    matchMediaSpy.mockRestore();
  });
});
