import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import '@/i18n';
import App from '@/App';
import { DEFAULT_MOCK_WORKSPACES } from '@/data/workspace.mock';
import { useAuthStore } from '@/stores/auth.store';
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

describe('Task 12 — Trip Management & Stop Sequence Guards', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useOnboardingStore.getState().resetOnboarding();
    useFleetStore.getState().resetFleetStore();
    useDriversStore.getState().resetDriversStore();
    useShipmentsStore.getState().resetShipmentsStore();
    useTripsStore.getState().resetTripsStore();
    useWorkspaceStore.setState({
      activeWorkspaceId: DEFAULT_MOCK_WORKSPACES[0].id,
      workspaces: [...DEFAULT_MOCK_WORKSPACES],
    });
    seedAuth();
  });

  it('validates vehicle/driver capacity on Trip creation and enforces skip explanation on Trip Detail stops', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/app/trips/create']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Create Simulated Trip/i }, { timeout: 6000 }),
    ).toBeInTheDocument();

    // Selecting maintenance vehicle veh-ap28 -> blocks creation cleanly
    await user.selectOptions(screen.getByLabelText(/Assigned Vehicle/i), 'veh-ap28');
    expect(screen.getByText(/Blocking Trip Dispatch Validation/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Create Simulated Trip/i })).toBeDisabled();

    // Switch to clean veh-tn30 + drv-deepan and associate SHP-4833
    await user.selectOptions(screen.getByLabelText(/Assigned Vehicle/i), 'veh-tn30');
    await user.selectOptions(screen.getByLabelText(/Assigned Driver/i), 'drv-deepan');
    await user.click(screen.getByRole('button', { name: /SHP-4833/i }));
    await user.type(
      screen.getByPlaceholderText(/NH-44 Bengaluru to Salem Multi-Drop/i),
      'Salem Emergency Recovery Haul',
    );
    await user.click(screen.getByRole('button', { name: /Create Simulated Trip/i }));

    expect(
      await screen.findByRole(
        'heading',
        { name: /Salem Emergency Recovery Haul/i },
        { timeout: 5000 },
      ),
    ).toBeInTheDocument();

    // Attempt to skip Stop 1 without explanation -> error alert displayed!
    await user.selectOptions(screen.getByLabelText(/Update status for stop 1/i), 'Skipped');
    expect(
      await screen.findByText(/explicit explanation \(min 4 characters\) is required/i),
    ).toBeInTheDocument();

    // Provide skip explanation -> completes update cleanly
    await user.type(
      screen.getByLabelText(/Skip explanation for stop 1/i),
      'Consolidated at alternate bay',
    );
    await user.selectOptions(screen.getByLabelText(/Update status for stop 1/i), 'Skipped');
    expect(screen.getByText(/Skip reason: Consolidated at alternate bay/i)).toBeInTheDocument();
  });
});
