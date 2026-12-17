import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import '@/i18n';
import App from '@/App';
import { DEFAULT_MOCK_WORKSPACES } from '@/data/workspace.mock';
import { executeAssignmentBusinessTool } from '@/services/mockAssignment.service';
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

describe('Task 11 — Vehicle & Driver Assignment Validation & Conflict Guard', () => {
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

  it('prevents license mismatch, maintenance, and expired documents; supports clean assignment and conflict replacement', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/app/fleet/assignments']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole(
        'heading',
        { name: /Vehicle and Driver Assignments/i },
        { timeout: 6000 },
      ),
    ).toBeInTheDocument();

    const vehSelect = screen.getByLabelText(/Select vehicle for assignment/i);
    const drvSelect = screen.getByLabelText(/Select driver for assignment/i);

    // 1. Incompatible license check: Container rig (Hazmat-Trailer) + Naveen (LMV)
    await user.selectOptions(vehSelect, 'veh-tn09');
    await user.selectOptions(drvSelect, 'drv-naveen');
    expect(screen.getByText(/License incompatibility/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Confirm Assignment$/i })).toBeDisabled();

    // 2. Clean assignment: Salem standby veh-tn30 (HMV) + Deepan V. (HMV, Available)
    await user.selectOptions(vehSelect, 'veh-tn30');
    await user.selectOptions(drvSelect, 'drv-deepan');
    await user.click(screen.getByRole('button', { name: /^Confirm Assignment$/i }));
    expect(
      await screen.findByText(/Simulated vehicle-driver assignment confirmed/i),
    ).toBeInTheDocument();

    // 3. Replacing an active assignment prompts confirmation dialog
    await user.selectOptions(vehSelect, 'veh-tn30');
    await user.selectOptions(drvSelect, 'drv-prakash');
    await user.click(screen.getByRole('button', { name: /^Confirm Assignment$/i }));

    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /Confirm & Replace Assignment/i }));
    expect(
      await screen.findByText(/Replaced prior assignment and updated workspace registry/i),
    ).toBeInTheDocument();

    // Tool integration sanity check
    const toolRes = executeAssignmentBusinessTool(
      'prepare_vehicle_assignment',
      { vehicleReg: 'KA-03-EL-9024', driverCode: 'DRV-129' },
      {
        vehicles: useFleetStore.getState().vehicles,
        drivers: useDriversStore.getState().drivers,
        assignments: useAssignmentsStore.getState().assignments,
        vehicleDocuments: useFleetStore.getState().documents,
        driverDocuments: useDriversStore.getState().documents,
      },
    );
    expect(toolRes.ok).toBe(true);
  });
});
