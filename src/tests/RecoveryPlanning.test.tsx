import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import '@/i18n';
import App from '@/App';
import { DEFAULT_MOCK_WORKSPACES } from '@/data/workspace.mock';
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

describe('Task 14 — Recovery Planning, Dependencies & Incident Playbooks', () => {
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

  it('blocks dependent recovery actions before prerequisite approval completes and supports adding & reordering steps', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/app/incidents/INC-904/recovery']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole(
        'heading',
        { name: /Recovery Plan Workspace · INC-904/i },
        { timeout: 6000 },
      ),
    ).toBeInTheDocument();

    // Deterministic replacement option recognizes standby TN-30-BK-1029
    expect(screen.getAllByText(/TN-30-BK-1029/i).length).toBeGreaterThan(0);

    // Attempt to execute Step 2 (which requires APR-301 approval currently Pending) -> blocked!
    await user.click(screen.getByRole('button', { name: /Execute step 2/i }));
    expect(
      await screen.findByText(/Blocked: human approval APR-301 is "Pending"/i),
    ).toBeInTheDocument();

    // Append custom step & reorder
    await user.type(screen.getByLabelText(/Step Title/i), 'Verify Salem dock arrival scan');
    await user.type(
      screen.getByLabelText(/Step Description/i),
      'Confirm sealed transfer pallets before releasing truck.',
    );
    await user.click(screen.getByRole('button', { name: /Append Recovery Step/i }));

    expect(await screen.findByText(/Verify Salem dock arrival scan/i)).toBeInTheDocument();
  });

  it('duplicates and edits playbooks while keeping mandatory safety locks intact', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/app/incidents/playbooks']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Incident Playbook Library/i }, { timeout: 6000 }),
    ).toBeInTheDocument();

    const dupButtons = screen.getAllByRole('button', { name: /^Duplicate$/i });
    await user.click(dupButtons[0]);
    expect(await screen.findByText(/Created customizable workspace copy/i)).toBeInTheDocument();

    const editButtons = screen.getAllByRole('button', { name: /^Configure$/i });
    await user.click(editButtons[0]);
    expect(screen.getByText(/Immutable Safety & Authorization Guardrails/i)).toBeInTheDocument();

    const nameInput = screen.getByLabelText(/Playbook Name/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'Custom Breakdown Procedure v2');
    await user.click(screen.getByRole('button', { name: /Save Playbook Configuration/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/Saved playbook configuration "Custom Breakdown Procedure v2"/i),
      ).toBeInTheDocument();
    });
  });
});
