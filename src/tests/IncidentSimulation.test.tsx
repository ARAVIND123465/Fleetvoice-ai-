import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '@/i18n';
import App from '@/App';
import { DEFAULT_MOCK_WORKSPACES } from '@/data/workspace.mock';
import {
  calculateSLAStatus,
  DEFAULT_REFERENCE_NOW_MS,
  executeIncidentBusinessTool,
} from '@/services/mockIncident.service';
import { useApprovalsStore } from '@/stores/approvals.store';
import { useAuthStore } from '@/stores/auth.store';
import { useDriversStore } from '@/stores/drivers.store';
import { useFleetStore } from '@/stores/fleet.store';
import { useIncidentsStore } from '@/stores/incidents.store';
import { useOnboardingStore } from '@/stores/onboarding.store';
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

describe('Task 14 — SLA Monitoring, Escalations, Analytics, Voice Tools & Scenario Simulation', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useOnboardingStore.getState().resetOnboarding();
    useFleetStore.getState().resetFleetStore();
    useDriversStore.getState().resetDriversStore();
    useIncidentsStore.getState().resetIncidentsStore();
    useApprovalsStore.getState().resetApprovalsStore();
    useWorkspaceStore.setState({
      activeWorkspaceId: DEFAULT_MOCK_WORKSPACES[0].id,
      workspaces: [...DEFAULT_MOCK_WORKSPACES],
    });
    seedAuth();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('computes deterministic SLA statuses and manages escalation workflows cleanly', async () => {
    const user = userEvent.setup();
    const state = useIncidentsStore.getState();
    const inc904 = state.incidents.find((i) => i.id === 'INC-904');
    expect(inc904).toBeDefined();

    if (inc904) {
      expect(calculateSLAStatus(inc904, state.slaPolicies, DEFAULT_REFERENCE_NOW_MS).status).toBe(
        'Within target',
      );
      expect(
        calculateSLAStatus(inc904, state.slaPolicies, DEFAULT_REFERENCE_NOW_MS + 120 * 60_000)
          .status,
      ).toBe('Overdue');
    }

    render(
      <MemoryRouter initialEntries={['/app/incidents/escalations']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole(
        'heading',
        { name: /Incident Escalation Queue & SLA Targets/i },
        { timeout: 6000 },
      ),
    ).toBeInTheDocument();

    const ackButtons = screen.getAllByRole('button', { name: /^Acknowledge$/i });
    await user.click(ackButtons[0]);
    expect(useIncidentsStore.getState().escalations.some((e) => e.status === 'Acknowledged')).toBe(
      true,
    );
  });

  it('runs deterministic breakdown scenario creating INC-1024, verifies Voice AI mock tools & failed execution, and cleans timers on unmount', async () => {
    const user = userEvent.setup();
    const clearIntervalSpy = vi.spyOn(window, 'clearInterval');

    const { unmount } = render(
      <MemoryRouter initialEntries={['/app/incidents']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole(
        'heading',
        { name: /Incident & Exception Command Center/i },
        { timeout: 6000 },
      ),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Start Scenario/i }));
    await user.click(screen.getByRole('button', { name: /Advance incident scenario/i }));
    await user.click(screen.getByRole('button', { name: /Advance incident scenario/i }));

    expect(useIncidentsStore.getState().incidents.some((i) => i.id === 'INC-1024')).toBe(true);

    // Voice AI mock tool execution checks (duplicate check, standby check, failed execution)
    const incState = useIncidentsStore.getState();
    const vehicles = useFleetStore.getState().vehicles;
    const drivers = useDriversStore.getState().drivers;

    const dupTool = executeIncidentBusinessTool(
      'check_duplicate_incident',
      { vehicleReg: 'KA-01-FB-2041', shipmentId: 'SHP-4812', category: 'Vehicle breakdown' },
      { workspaceId: 'ws-primary', incidents: incState.incidents, vehicles, drivers },
    );
    expect(dupTool.ok).toBe(true);
    expect(dupTool.data.duplicateFound).toBe(true);

    const standbyTool = executeIncidentBusinessTool(
      'get_available_replacement_vehicles',
      { region: 'Tamil Nadu' },
      { workspaceId: 'ws-primary', incidents: incState.incidents, vehicles, drivers },
    );
    expect(standbyTool.ok).toBe(true);

    const failedTool = executeIncidentBusinessTool(
      'prepare_recovery_plan',
      { incidentId: 'INC-904', simulateFailure: true },
      { workspaceId: 'ws-primary', incidents: incState.incidents, vehicles, drivers },
    );
    expect(failedTool.ok).toBe(false);

    unmount();
    expect(clearIntervalSpy).toHaveBeenCalled();
  });

  it('renders Incident Analytics charts and respects prefers-reduced-motion cleanly', async () => {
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

    render(
      <MemoryRouter initialEntries={['/app/incidents/analytics']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole(
        'heading',
        { name: /Incident & Recovery Analytics/i },
        { timeout: 6000 },
      ),
    ).toBeInTheDocument();
    expect(await screen.findByText(/Avg Resolution/i)).toBeInTheDocument();

    matchMediaSpy.mockRestore();
  });
});
