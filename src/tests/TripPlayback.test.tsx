import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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

describe('Task 13 — Trip Playback, Location History, Warehouses & Analytics', () => {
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

  it('distinguishes signal gaps from stationary stops on Location History page', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/app/tracking/history']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Vehicle Location History/i }, { timeout: 5000 }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Location telemetry signal gap \(not inferred as driver stop\/unsafe\)/i),
    ).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/Filter history by event type/i), 'Signal gap');
    expect(screen.getByText(/Signal gap near Thoppur Ghat/i)).toBeInTheDocument();
  });

  it('supports playback Play/Pause/Restart, 1x/2x/5x/10x speeds, step controls, and timer cleanup', async () => {
    const user = userEvent.setup();
    const clearIntervalSpy = vi.spyOn(window, 'clearInterval');

    const { unmount } = render(
      <MemoryRouter initialEntries={['/app/tracking/playback/TRP-302']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole(
        'heading',
        { name: /Simulated Playback · TRP-302/i },
        { timeout: 5000 },
      ),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Next historical event/i }));
    expect(screen.getByText(/Step 2\/4/i)).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/Playback speed multiplier/i), '10');
    await user.click(screen.getByRole('button', { name: /Play trip playback/i }));
    expect(screen.getByText(/Replaying · 10x/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Pause trip playback/i }));
    await user.click(screen.getByRole('button', { name: /Restart trip playback/i }));
    expect(screen.getByText(/Step 1\/4/i)).toBeInTheDocument();

    unmount();
    expect(clearIntervalSpy).toHaveBeenCalled();
  });

  it('renders Warehouse waiting queue metrics & simulated coordinator call notice plus Tracking Analytics charts', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/app/tracking/warehouses']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole(
        'heading',
        { name: /Warehouse Location & Arrival Monitoring/i },
        { timeout: 5000 },
      ),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/Extended Wait Exceeded/i).length).toBeGreaterThan(0);

    const callButtons = screen.getAllByRole('button', { name: /Coordinator Call/i });
    await user.click(callButtons[0]);
    expect(
      screen.getByText(/Simulated warehouse dock coordination call queued/i),
    ).toBeInTheDocument();

    // Also render Tracking Analytics route
    render(
      <MemoryRouter initialEntries={['/app/tracking/analytics']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole(
        'heading',
        { name: /Tracking & Geofence Analytics/i },
        { timeout: 5000 },
      ),
    ).toBeInTheDocument();
    expect(await screen.findByText(/Tracking Availability/i)).toBeInTheDocument();
  });
});
