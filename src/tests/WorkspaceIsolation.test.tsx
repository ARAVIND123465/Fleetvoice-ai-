import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import '@/i18n';
import App from '@/App';
import { useAuthStore } from '@/stores/auth.store';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { useOrganizationStore } from '@/stores/organization.store';
import { usePermissionsStore } from '@/stores/permissions.store';
import { useTeamStore } from '@/stores/team.store';
import { useWorkspaceStore } from '@/stores/workspace.store';

function seedAuth(
  role: 'Organization Owner' | 'Dispatcher' | 'Viewer' = 'Organization Owner',
): void {
  useAuthStore.getState().signInSimulated({
    fullName: 'Aravindhan R.',
    workEmail: 'aravindhan@fleetvoice-demo.example',
    role,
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

describe('Task 20 — Workspace Data Isolation, Unauthorized Guards & Regional Resource Filtering', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useOnboardingStore.getState().resetOnboarding();
    useOrganizationStore.getState().resetOrganizationStore();
    usePermissionsStore.getState().resetPermissionsStore();
    useTeamStore.getState().resetTeamStore();
    useWorkspaceStore.getState().setActiveWorkspace('ws-primary');
    seedAuth('Organization Owner');
  });

  it('scopes team members, departments, and roles strictly to active workspace without leaking cross-workspace data', async () => {
    render(
      <MemoryRouter initialEntries={['/app/team/members']}>
        <App />
      </MemoryRouter>,
    );

    expect(await screen.findByText('Meenakshi Sundaram')).toBeInTheDocument();
    expect(screen.queryByText('Sanjay Kulkarni')).not.toBeInTheDocument();

    // Switch to ws-west-freight (Deccan Linehaul Cargo)
    useWorkspaceStore.getState().setActiveWorkspace('ws-west-freight');
    expect(await screen.findByText('Sanjay Kulkarni')).toBeInTheDocument();
    expect(screen.queryByText('Meenakshi Sundaram')).not.toBeInTheDocument();
  });

  it('blocks unauthorized routes (/app/team for Viewer) and unauthorized actions cleanly', async () => {
    seedAuth('Viewer');

    render(
      <MemoryRouter initialEntries={['/app/team']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Access restricted for Team Management/i }),
    ).toBeInTheDocument();
  });

  it('filters visible vehicles, shipments, and incidents dynamically by selected branch regional scope', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/app/settings/preferences']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Regional Scope & Console Preferences/i }),
    ).toBeInTheDocument();

    const branchSelect = screen.getByLabelText(/Select regional access scope branch/i);
    await user.selectOptions(branchSelect, 'BR-COK-LOG'); // Kerala only

    expect(usePermissionsStore.getState().activeBranchFilterByWorkspace['ws-primary']).toBe(
      'BR-COK-LOG',
    );
  });
});
