import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import '@/i18n';
import App from '@/App';
import { DEFAULT_MOCK_WORKSPACES } from '@/data/workspace.mock';
import { MOCK_CONTROL_TOWER_INCIDENTS } from '@/data/incidents.mock';
import {
  calculateDocumentStatus,
  deriveFleetAnalytics,
  executeVehicleBusinessTool,
} from '@/services/mockFleet.service';
import { useAuthStore } from '@/stores/auth.store';
import { useAssignmentsStore } from '@/stores/assignments.store';
import { useDriversStore } from '@/stores/drivers.store';
import { useFleetStore } from '@/stores/fleet.store';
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

describe('Task 11 — Enterprise Fleet Management', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useOnboardingStore.getState().resetOnboarding();
    useFleetStore.getState().resetFleetStore();
    useDriversStore.getState().resetDriversStore();
    useAssignmentsStore.getState().resetAssignmentsStore();
    useWorkspaceStore.setState({
      activeWorkspaceId: DEFAULT_MOCK_WORKSPACES[0].id,
      workspaces: [...DEFAULT_MOCK_WORKSPACES],
    });
    seedAuth();
  });

  it('renders fleet KPIs, filters vehicles, toggles grid/table views, and scopes by workspace', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/app/fleet']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Fleet and Vehicles/i }, { timeout: 6000 }),
    ).toBeInTheDocument();

    expect(screen.getByText('Total vehicles')).toBeInTheDocument();
    expect(screen.getByText('KA-01-FB-2041')).toBeInTheDocument();

    // Filter by status
    await user.selectOptions(screen.getByLabelText(/Filter by vehicle status/i), 'Available');
    expect(screen.getByText('TN-30-BK-1029')).toBeInTheDocument();
    expect(screen.queryByText('KA-01-FB-2041')).not.toBeInTheDocument();

    // Switch to Grid view cleanly
    await user.click(screen.getByRole('button', { name: /^Grid$/i }));
    expect(screen.getAllByRole('article').length).toBeGreaterThan(0);

    // Switch workspace -> scoped to Kaveri Cold-Chain Fleet
    await user.click(screen.getByRole('button', { name: /Switch workspace/i }));
    await user.click(screen.getByRole('option', { name: /Kaveri Cold-Chain Fleet/i }));
    await waitFor(() => {
      expect(screen.getByText('KA-51-CC-7210')).toBeInTheDocument();
    });
    expect(screen.queryByText('TN-30-BK-1029')).not.toBeInTheDocument();
  });

  it('validates duplicate registrations, creates and edits vehicles, and enforces archive dependencies', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/app/fleet/create']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Add Simulated Vehicle/i }, { timeout: 6000 }),
    ).toBeInTheDocument();

    // Attempt duplicate registration -> blocked
    const regInput = screen.getByPlaceholderText(/KA-01-FB-2099/i);
    await user.type(regInput, 'KA-01-FB-2041');
    await user.type(screen.getByPlaceholderText(/BharatBenz 2823R/i), 'Duplicate Unit');
    await user.type(screen.getByPlaceholderText(/^BharatBenz$/i), 'BharatBenz');
    await user.type(screen.getByPlaceholderText(/^2823R$/i), '2823R');
    await user.click(screen.getByRole('button', { name: /Save Simulated Vehicle/i }));

    expect(await screen.findByText(/already exists in this workspace/i)).toBeInTheDocument();

    // Change to unique registration -> creates and opens detail page
    await user.clear(regInput);
    await user.type(regInput, 'TN-99-NEW-7701');
    await user.click(screen.getByRole('button', { name: /Save Simulated Vehicle/i }));

    expect(
      await screen.findByRole('heading', { name: /TN-99-NEW-7701/i }, { timeout: 5000 }),
    ).toBeInTheDocument();

    // Edit newly created vehicle
    await user.click(screen.getByRole('link', { name: /Edit Vehicle/i }));
    const nameInput = await screen.findByPlaceholderText(/BharatBenz 2823R/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'Updated Corridor Heavy');
    await user.click(screen.getByRole('button', { name: /Save Vehicle Changes/i }));

    expect(
      await screen.findByRole('heading', { name: /Updated Corridor Heavy/i }),
    ).toBeInTheDocument();

    // Store archive guard blocks active shipment unit
    const archiveBlocked = useFleetStore.getState().archiveVehicle('veh-ka01', 'Aravindhan R.');
    expect(archiveBlocked.ok).toBe(false);
    expect(archiveBlocked.error).toMatch(/SHP-4812/i);
  });

  it('creates maintenance, requires explicit operator roadworthy review, computes document expiry, and validates business tools', async () => {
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

    expect(calculateDocumentStatus('2026-12-01')).toBe('Expired');
    expect(calculateDocumentStatus('2026-12-25')).toBe('Expiring soon');
    expect(calculateDocumentStatus('2027-08-01')).toBe('Valid');

    const analytics = deriveFleetAnalytics(
      useFleetStore.getState().vehicles.filter((v) => v.workspaceId === 'ws-primary'),
      useFleetStore.getState().maintenance.filter((m) => m.workspaceId === 'ws-primary'),
      MOCK_CONTROL_TOWER_INCIDENTS.filter((i) => i.workspaceId === 'ws-primary'),
    );
    expect(analytics.utilizationPct).toBeGreaterThan(0);

    const toolRes = executeVehicleBusinessTool(
      'get_available_vehicles',
      { region: 'Tamil Nadu' },
      {
        vehicles: useFleetStore.getState().vehicles.filter((v) => v.workspaceId === 'ws-primary'),
        assignments: useAssignmentsStore.getState().assignments,
        maintenance: useFleetStore.getState().maintenance,
      },
    );
    expect(toolRes.ok).toBe(true);
    expect(toolRes.data.count).toBeGreaterThan(0);

    render(
      <MemoryRouter initialEntries={['/app/fleet/maintenance']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole(
        'heading',
        { name: /Vehicle Maintenance Management/i },
        { timeout: 6000 },
      ),
    ).toBeInTheDocument();

    // Complete in-progress maintenance MNT-202 for AP-28-TR-3310 -> stays Under maintenance until explicit review!
    const completeBtn = screen.getByRole('button', { name: /Complete Service/i });
    await user.click(completeBtn);

    expect(useFleetStore.getState().vehicles.find((v) => v.id === 'veh-ap28')?.status).toBe(
      'Under maintenance',
    );

    // Explicit operator roadworthy approval unlocks availability
    const approveBtns = await screen.findAllByRole('button', { name: /Approve Roadworthy/i });
    await user.click(approveBtns[0]);
    expect(useFleetStore.getState().vehicles.find((v) => v.id === 'veh-ap28')?.status).toBe(
      'Available',
    );

    matchMediaSpy.mockRestore();
  });
});
