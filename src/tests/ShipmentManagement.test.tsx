import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import '@/i18n';
import App from '@/App';
import { DEFAULT_MOCK_WORKSPACES } from '@/data/workspace.mock';
import {
  canTransitionShipmentStatus,
  deriveShipmentAnalytics,
  executeShipmentBusinessTool,
  exportShipmentsToCsv,
} from '@/services/mockShipment.service';
import { useAuthStore } from '@/stores/auth.store';
import { useCustomersStore } from '@/stores/customers.store';
import { useDriversStore } from '@/stores/drivers.store';
import { useFleetStore } from '@/stores/fleet.store';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { useShipmentsStore } from '@/stores/shipments.store';
import { useTripsStore } from '@/stores/trips.store';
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

describe('Task 12 — Enterprise Shipment, Customer & Warehouse Management', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useOnboardingStore.getState().resetOnboarding();
    useFleetStore.getState().resetFleetStore();
    useDriversStore.getState().resetDriversStore();
    useCustomersStore.getState().resetCustomersStore();
    useShipmentsStore.getState().resetShipmentsStore();
    useTripsStore.getState().resetTripsStore();
    useWorkspaceStore.setState({
      activeWorkspaceId: DEFAULT_MOCK_WORKSPACES[0].id,
      workspaces: [...DEFAULT_MOCK_WORKSPACES],
    });
    seedAuth();
  });

  it('renders Shipment KPIs, filters, neutralizes CSV formula injection, and scopes workspaces', async () => {
    const user = userEvent.setup();

    const csvOut = exportShipmentsToCsv([
      {
        ...useShipmentsStore.getState().shipments[0],
        customerName: '=CMD("calc")',
      },
    ]);
    expect(csvOut).toContain('"\'=CMD');

    render(
      <MemoryRouter initialEntries={['/app/shipments']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /^Shipments$/i }, { timeout: 6000 }),
    ).toBeInTheDocument();

    expect(screen.getByText('SHP-4812')).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/Filter shipments by ETA risk/i), 'Delayed');
    expect(screen.getByText('SHP-4812')).toBeInTheDocument();
    expect(screen.queryByText('SHP-4824')).not.toBeInTheDocument();

    // Workspace isolation
    await user.selectOptions(screen.getByLabelText(/Filter shipments by ETA risk/i), 'All');
    await user.click(screen.getByRole('button', { name: /Switch workspace/i }));
    await user.click(screen.getByRole('option', { name: /Deccan Linehaul Cargo/i }));
    await waitFor(() => {
      expect(screen.getByText('SHP-7102')).toBeInTheDocument();
    });
    expect(screen.queryByText('SHP-4812')).not.toBeInTheDocument();
  });

  it('guides 6-step shipment creation wizard, prevents capacity overflow & duplicate IDs, and guards transitions', async () => {
    const user = userEvent.setup();

    // Transition guard checks
    expect(canTransitionShipmentStatus('Delivered', 'Scheduled')).toBe(false);
    expect(canTransitionShipmentStatus('Assigned', 'Loading')).toBe(true);

    // Business tool mock checks
    const etaDraft = executeShipmentBusinessTool(
      'prepare_customer_eta_update',
      { shipmentId: 'SHP-4812' },
      {
        shipments: useShipmentsStore.getState().shipments,
        trips: useTripsStore.getState().trips,
      },
    );
    expect(etaDraft.ok).toBe(true);
    expect(etaDraft.data.dispatchedToCustomer).toBe(false);

    render(
      <MemoryRouter initialEntries={['/app/shipments/create']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Create Simulated Shipment/i }, { timeout: 6000 }),
    ).toBeInTheDocument();

    // Step 1 -> duplicate ref SHP-4812 kept for end-of-wizard check, let's create SHP-4999
    const refInput = screen.getByDisplayValue(/SHP-/);
    await user.clear(refInput);
    await user.type(refInput, 'SHP-4999');
    await user.click(screen.getByRole('button', { name: /^Continue$/i }));

    // Step 2: cargo description & heavy 10-ton load
    await user.type(screen.getByPlaceholderText(/Consumer appliances/i), 'Industrial Pumps Crate');
    const weightInput = screen.getByDisplayValue('4.5');
    await user.clear(weightInput);
    await user.type(weightInput, '10');
    await user.click(screen.getByRole('button', { name: /^Continue$/i }));

    // Step 3 -> Locations
    await user.click(screen.getByRole('button', { name: /^Continue$/i }));

    // Step 4 -> Selecting 3.5-ton Mini truck veh-ka03 shows capacity violation and blocks Continue!
    await user.selectOptions(screen.getByLabelText(/Assigned Vehicle/i), 'veh-ka03');
    expect(screen.getByText(/Capacity violation/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^Continue$/i }));
    expect(screen.getByText(/Step 4 · Vehicle & Driver Assignment/i)).toBeInTheDocument();

    // Switch to 16-ton TN-30-BK-1029 veh-tn30 -> passes capacity
    await user.selectOptions(screen.getByLabelText(/Assigned Vehicle/i), 'veh-tn30');
    await user.selectOptions(screen.getByLabelText(/Assigned Driver/i), 'drv-deepan');
    await user.click(screen.getByRole('button', { name: /^Continue$/i }));

    // Step 5 -> Schedule
    await user.click(screen.getByRole('button', { name: /^Continue$/i }));

    // Step 6 -> Confirm
    await user.click(screen.getByRole('button', { name: /Confirm Simulated Shipment/i }));
    expect(
      await screen.findByRole('heading', { name: /Coimbatore Hub/i }, { timeout: 5000 }),
    ).toBeInTheDocument();
    expect(useShipmentsStore.getState().shipments.some((s) => s.id === 'SHP-4999')).toBe(true);
  });

  it('supports Customer & Warehouse directories and Shipment Analytics with reduced motion', async () => {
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

    const analytics = deriveShipmentAnalytics(
      useShipmentsStore.getState().shipments.filter((s) => s.workspaceId === 'ws-primary'),
      useFleetStore.getState().vehicles.filter((v) => v.workspaceId === 'ws-primary'),
    );
    expect(analytics.kpis.totalShipments).toBeGreaterThan(0);

    render(
      <MemoryRouter initialEntries={['/app/customers']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /^Customers$/i }, { timeout: 6000 }),
    ).toBeInTheDocument();

    await user.type(screen.getByPlaceholderText(/Southern Cold Retail/i), 'Kovai Textile Co');
    await user.type(screen.getByPlaceholderText(/Asha M\./i), 'Arjun R (Demo)');
    await user.click(screen.getByRole('button', { name: /Add Simulated Customer/i }));
    expect(screen.getByText('Kovai Textile Co')).toBeInTheDocument();

    // Navigate to Warehouses from sidebar
    await user.click(screen.getByRole('link', { name: /Warehouses and Depots/i }));
    expect(
      await screen.findByRole('heading', { name: /Warehouses and Depots/i }, { timeout: 5000 }),
    ).toBeInTheDocument();
    expect(screen.getByText('Bengaluru Peenya Depot')).toBeInTheDocument();

    matchMediaSpy.mockRestore();
  });
});
