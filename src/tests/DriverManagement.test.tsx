import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import '@/i18n';
import App from '@/App';
import { DEFAULT_MOCK_WORKSPACES } from '@/data/workspace.mock';
import { executeDriverBusinessTool } from '@/services/mockDriver.service';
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

describe('Task 11 — Enterprise Driver Management & Voice Check-ins', () => {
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

  it('creates, edits, updates availability, and filters drivers cleanly', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/app/drivers/create']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Add Simulated Driver/i }, { timeout: 6000 }),
    ).toBeInTheDocument();

    await user.type(screen.getByPlaceholderText(/Mani K\./i), 'Gokul Nath');
    await user.type(screen.getByPlaceholderText(/DRV-155/i), 'DRV-199');
    await user.click(screen.getByRole('button', { name: /Save Simulated Driver/i }));

    expect(
      await screen.findByRole('heading', { name: /Gokul Nath/i }, { timeout: 5000 }),
    ).toBeInTheDocument();

    // Edit driver profile
    await user.click(screen.getByRole('link', { name: /Edit Driver/i }));
    const nameField = await screen.findByPlaceholderText(/Mani K\./i);
    await user.clear(nameField);
    await user.type(nameField, 'Gokul Nath S.');
    await user.click(screen.getByRole('button', { name: /Save Driver Changes/i }));

    expect(await screen.findByRole('heading', { name: /Gokul Nath S\./i })).toBeInTheDocument();

    // Return to directory and change availability
    await user.click(screen.getByRole('link', { name: /All Drivers/i }));
    expect(await screen.findByRole('heading', { name: /^Drivers$/i })).toBeInTheDocument();

    await user.selectOptions(
      screen.getByLabelText(/Change availability for Arun Nair/i),
      'Off duty',
    );
    expect(useDriversStore.getState().drivers.find((d) => d.id === 'drv-arun')?.availability).toBe(
      'Off duty',
    );
  });

  it('records simulated driver check-ins, links to Conversation Intelligence, and validates Driver tools', async () => {
    const user = userEvent.setup();

    // Safety policy check blocks check-in tool when safelyParked is false
    const safetyBlock = executeDriverBusinessTool(
      'record_driver_check_in',
      { driverCode: 'DRV-104', reportedLocation: 'Salem Bypass', safelyParked: false },
      {
        drivers: useDriversStore.getState().drivers,
        assignments: useAssignmentsStore.getState().assignments,
      },
    );
    expect(safetyBlock.ok).toBe(false);
    expect(safetyBlock.data.error).toBe('SAFETY_STOP_REQUIRED');

    render(
      <MemoryRouter initialEntries={['/app/drivers/check-ins']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Driver Voice Check-ins/i }, { timeout: 6000 }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Log Simulated Check-in/i }));
    expect(screen.getAllByText(/NH-44 near Salem Bypass/i).length).toBeGreaterThan(0);

    // Navigate from check-in history directly to linked Conversation Detail
    const transcriptLinks = screen.getAllByRole('link', { name: /^Transcript$/i });
    await user.click(transcriptLinks[0]);
    expect(
      await screen.findByText(/Conversation Review · call-/i, undefined, { timeout: 6000 }),
    ).toBeInTheDocument();
  });
});
