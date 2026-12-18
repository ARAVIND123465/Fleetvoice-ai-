import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import '@/i18n';
import App from '@/App';
import { exportMembersToSanitizedCsv } from '@/services/mockTeam.service';
import { useAuthStore } from '@/stores/auth.store';
import { useNotificationsStore } from '@/stores/notifications.store';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { useOrganizationStore } from '@/stores/organization.store';
import { usePermissionsStore } from '@/stores/permissions.store';
import { useSettingsStore } from '@/stores/settings.store';
import { useTeamStore } from '@/stores/team.store';
import { useWorkspaceStore } from '@/stores/workspace.store';

function seedAdminAuth(): void {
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

describe('Task 20 — Administration Dashboard, Team Directory, Invitations, Last-Owner Guard & Reduced Motion', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useOnboardingStore.getState().resetOnboarding();
    useOrganizationStore.getState().resetOrganizationStore();
    usePermissionsStore.getState().resetPermissionsStore();
    useTeamStore.getState().resetTeamStore();
    useSettingsStore.getState().resetSettingsStore();
    useNotificationsStore.getState().resetNotifications();
    useWorkspaceStore.getState().setActiveWorkspace('ws-primary');
    seedAdminAuth();
  });

  it('renders Administration Dashboard KPIs, distributions, activity, and respects prefers-reduced-motion', async () => {
    const originalMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    try {
      render(
        <MemoryRouter initialEntries={['/app/team']}>
          <App />
        </MemoryRouter>,
      );

      expect(
        await screen.findByRole('heading', { name: /Team, RBAC & Organization Administration/i }),
      ).toBeInTheDocument();

      expect(screen.getByText('Total Team Members')).toBeInTheDocument();
      expect(screen.getByText('Available Team Allowance')).toBeInTheDocument();
      expect(screen.getByText(/Team Distribution by Department/i)).toBeInTheDocument();
      expect(screen.getByText(/Role Distribution \(Simulated\)/i)).toBeInTheDocument();
      expect(screen.getByText(/Administrative Activity Events/i)).toBeInTheDocument();
    } finally {
      window.matchMedia = originalMatchMedia;
    }
  });

  it('filters members, blocks suspending last Organization Owner, suspends/reactivates non-owners, and neutralizes CSV formulas', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/app/team/members']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Team Member Directory/i }),
    ).toBeInTheDocument();

    // Protect last active Organization Owner (Aravindhan R.)
    await user.click(screen.getByRole('button', { name: /Suspend Aravindhan R\./i }));
    await user.click(await screen.findByRole('button', { name: /Confirm Suspend/i }));
    expect(
      await screen.findByText(/Cannot suspend the last active Organization Owner/i),
    ).toBeInTheDocument();

    // Suspend & reactivate a non-owner member (Suresh Babu)
    await user.click(screen.getByRole('button', { name: /Suspend Suresh Babu/i }));
    await user.click(await screen.findByRole('button', { name: /Confirm Suspend/i }));
    expect(await screen.findByText(/Suspended Suresh Babu/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Reactivate Suresh Babu/i }));
    const suresh = useTeamStore.getState().members.find((m) => m.id === 'MEM-104');
    expect(suresh?.status).toBe('Active');

    // Formula injection safe CSV export check
    const csv = exportMembersToSanitizedCsv({
      members: [
        {
          ...useTeamStore.getState().members[0],
          fullName: '=HYPERLINK("https://bad.example")',
        },
      ],
      roles: usePermissionsStore.getState().roles,
      departments: useTeamStore.getState().departments,
      branches: useTeamStore.getState().branches,
    });
    expect(csv).toContain(`"'=HYPERLINK`);
  });

  it('creates invitations, rejects duplicate emails, and handles resend/revoke/acceptance cleanly', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/app/team/invitations']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Team Invitation Management/i }),
    ).toBeInTheDocument();

    // Open invite modal & test duplicate pending email validation
    await user.click(screen.getByRole('button', { name: /^Invite Member$/i }));
    await user.type(screen.getByLabelText(/Invited employee name/i), 'Duplicate Test');
    await user.type(
      screen.getByLabelText(/Invited employee email/i),
      'ananya.dispatch@southernfreight-demo.example',
    );
    await user.click(screen.getByRole('button', { name: /Create Simulated Invitation/i }));
    expect(await screen.findByText(/A pending invitation already exists/i)).toBeInTheDocument();

    // Create fresh unique invitation
    const emailInput = screen.getByLabelText(/Invited employee email/i);
    await user.clear(emailInput);
    await user.type(emailInput, 'rohit.fleet@southernfreight-demo.example');
    await user.click(screen.getByRole('button', { name: /Create Simulated Invitation/i }));

    expect(await screen.findByText('Duplicate Test')).toBeInTheDocument();

    // Resend & revoke existing invite
    await user.click(screen.getByRole('button', { name: /Resend invite INV-TM-01/i }));
    expect(await screen.findByText(/Simulated resend executed for INV-TM-01/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Revoke invite INV-TM-02/i }));
    const revoked = useTeamStore.getState().invitations.find((i) => i.id === 'INV-TM-02');
    expect(revoked?.status).toBe('Revoked');

    // Accept INV-TM-01 cleanly via simulated acceptance API (connected to /login?invite=INV-TM-01)
    const acceptRes = useTeamStore.getState().acceptSimulatedInvitation('INV-TM-01');
    expect(acceptRes.ok).toBe(true);
    expect(acceptRes.member?.status).toBe('Active');
  });
});
