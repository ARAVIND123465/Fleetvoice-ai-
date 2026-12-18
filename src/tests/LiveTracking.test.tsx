import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import '@/i18n';
import App from '@/App';
import { DEFAULT_MOCK_WORKSPACES } from '@/data/workspace.mock';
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

describe('Task 13 — Live Fleet Tracking Dashboard & Vehicle Tracker', () => {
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

  it('renders map, KPIs, synchronizes marker selection with directory, and supports map controls & filters', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/app/tracking']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Live Fleet Tracking/i }, { timeout: 5000 }),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/Simulation Mode/i).length).toBeGreaterThan(0);

    // Interactive SVG map + vehicle marker selection syncs selectedVehicleId and popup
    const tn09Marker = await screen.findByRole(
      'button',
      { name: /Select tracked vehicle TN-09-TR-8840/i },
      { timeout: 5000 },
    );
    await user.click(tn09Marker);
    expect(useTrackingStore.getState().selectedVehicleId).toBe('veh-tn09');

    // Zoom, pan, layer toggles, cluster toggle, reset
    const initialZoom = useTrackingStore.getState().viewport.zoom;
    await user.click(screen.getByRole('button', { name: /Zoom in fleet map/i }));
    expect(useTrackingStore.getState().viewport.zoom).toBeGreaterThan(initialZoom);

    await user.click(screen.getByRole('button', { name: /Pan map left/i }));
    expect(useTrackingStore.getState().viewport.panX).not.toBe(0);

    await user.click(screen.getByRole('button', { name: /Routes/i }));
    expect(useTrackingStore.getState().viewport.showRoutes).toBe(false);

    await user.click(screen.getByRole('button', { name: /Cluster/i }));
    expect(useTrackingStore.getState().viewport.clusterMarkers).toBe(true);

    await user.click(screen.getByRole('button', { name: /Reset map viewport/i }));
    expect(useTrackingStore.getState().viewport.zoom).toBe(1);

    // Filter directory by tracking status and search
    await user.selectOptions(
      screen.getByLabelText(/Filter directory by tracking status/i),
      'Breakdown reported',
    );
    expect(screen.getByText(/Fleet Directory \(1\)/i)).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/Filter directory by tracking status/i), 'All');
    await user.type(screen.getByLabelText(/Search tracked fleet directory/i), 'AP-28');
    expect(screen.getByText(/Fleet Directory \(1\)/i)).toBeInTheDocument();
  });

  it('shows last known location notice for offline vehicle and isolates workspace tracking records', async () => {
    render(
      <MemoryRouter initialEntries={['/app/tracking/vehicles/veh-ap28']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole(
        'heading',
        { name: /AP-28-TR-3310 Live Telemetry/i },
        { timeout: 5000 },
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(/Vehicle telemetry is currently offline/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Shamshabad Workshop Bay 3/i).length).toBeGreaterThan(0);

    // Switch workspace to Cold-Chain -> KA-19 exists, AP-28 offline record is isolated away
    useWorkspaceStore.getState().setActiveWorkspace('ws-coldchain');
    await waitFor(() => {
      expect(screen.getByText(/Tracked vehicle not found/i)).toBeInTheDocument();
    });
  });
});
