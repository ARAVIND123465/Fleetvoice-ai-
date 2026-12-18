import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import '@/i18n';
import App from '@/App';
import { checkCanDeleteCustomRole } from '@/services/mockTeam.service';
import { useAuthStore } from '@/stores/auth.store';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { useOrganizationStore } from '@/stores/organization.store';
import { usePermissionsStore } from '@/stores/permissions.store';
import { useTeamStore } from '@/stores/team.store';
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

describe('Task 20 — Roles Management, Protected System Roles, 6-Step Custom Role Builder & Permission Matrix', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useOnboardingStore.getState().resetOnboarding();
    useOrganizationStore.getState().resetOrganizationStore();
    usePermissionsStore.getState().resetPermissionsStore();
    useTeamStore.getState().resetTeamStore();
    useWorkspaceStore.getState().setActiveWorkspace('ws-primary');
    seedAuth();
  });

  it('protects mandatory system roles and separates Platform Super Admin from organization roles', async () => {
    render(
      <MemoryRouter initialEntries={['/app/team/roles']}>
        <App />
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: /Roles Management/i })).toBeInTheDocument();
    expect(
      screen.getByText(/Platform Super Admin \(Out of Organization Scope\)/i),
    ).toBeInTheDocument();

    const sysDelete = checkCanDeleteCustomRole({
      roles: usePermissionsStore.getState().roles,
      members: useTeamStore.getState().members,
      invitations: useTeamStore.getState().invitations,
      roleId: 'ROLE-OWNER',
    });
    expect(sysDelete.allowed).toBe(false);
    expect(sysDelete.reason).toMatch(/protected system role/i);
  });

  it('builds a custom role from 0 default permissions with dependency auto-resolution, assigns it, and blocks deleting assigned custom roles', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/app/team/roles/create']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Create Custom Organization Role/i }),
    ).toBeInTheDocument();

    // Step 1: Name & description
    await user.type(screen.getByLabelText(/Custom role name/i), 'Salem Night Supervisor');
    await user.type(
      screen.getByLabelText(/Custom role description/i),
      'Coordinates night breakdown response and corridor status updates.',
    );
    await user.click(screen.getByRole('button', { name: /Continue/i }));

    // Step 2: Modules (Voice AI added so voice_agents.publish shows in Step 3)
    await user.click(screen.getByLabelText('Voice AI'));
    await user.click(screen.getByRole('button', { name: /Continue/i }));

    // Step 3: Default is 0 permissions; toggle voice_agents.publish -> Dependency Warning appears -> Auto-add!
    expect(screen.getByText(/0 permission\(s\) selected/i)).toBeInTheDocument();
    await user.click(screen.getByLabelText(/Publish Voice Agents/i));
    expect(await screen.findByText(/Permission Dependency Warning/i)).toBeInTheDocument();
    await user.click(
      screen.getByRole('button', { name: /Auto-Add Required View\/Edit Dependencies/i }),
    );

    // Step 4 -> 5 -> 6 -> Save
    await user.click(screen.getByRole('button', { name: /Continue/i }));
    await user.click(screen.getByRole('button', { name: /Continue/i }));
    await user.click(screen.getByRole('button', { name: /Continue/i }));
    await user.click(screen.getByRole('button', { name: /Save Custom Role/i }));

    const createdRole = usePermissionsStore
      .getState()
      .roles.find((r) => r.name === 'Salem Night Supervisor');
    expect(createdRole).toBeDefined();
    expect(createdRole?.permissions).toContain('voice_agents.view');
    expect(createdRole?.permissions).toContain('voice_agents.publish');

    // Assign custom role to Suresh Babu (MEM-104), then confirm role cannot be deleted while assigned
    const assignRes = useTeamStore.getState().updateMemberAssignment({
      memberId: 'MEM-104',
      roleId: createdRole!.id,
      actorName: 'Aravindhan R.',
    });
    expect(assignRes.ok).toBe(true);

    const blockedDelete = useTeamStore
      .getState()
      .deleteUnusedCustomRole(createdRole!.id, 'Aravindhan R.');
    expect(blockedDelete.ok).toBe(false);
    expect(blockedDelete.error).toMatch(/currently referenced by 1 member/i);
  });

  it('renders interactive Permission Matrix and Effective Permission Inspector cleanly', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/app/team/permissions']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', {
        name: /Interactive Permission Matrix & Effective Inspector/i,
      }),
    ).toBeInTheDocument();

    const memberSelect = screen.getByLabelText(/Inspect effective permissions for member/i);
    await user.selectOptions(memberSelect, 'MEM-108'); // Suspended member
    expect(
      await screen.findByText(/Zero active permissions granted \(Suspended default-deny state\)/i),
    ).toBeInTheDocument();
  });
});
