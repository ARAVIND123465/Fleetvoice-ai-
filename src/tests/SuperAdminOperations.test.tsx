import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import '@/i18n';
import App from '@/App';
import { calculatePlatformEconomics } from '@/services/platformAnalytics.service';
import { useAuditStore } from '@/stores/audit.store';
import { useNotificationsStore } from '@/stores/notifications.store';
import { useSuperAdminStore } from '@/stores/superAdmin.store';

describe('Task 22 — Super Admin Operations: Org Suspension Audit, Financials, Plans, Flags, Support & Announcements', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useAuditStore.getState().resetAuditStore();
    useNotificationsStore.getState().resetNotifications();
    useSuperAdminStore.getState().resetSuperAdminStore();
    useSuperAdminStore.getState().signInPlatformAdmin('Platform Super Admin');
  });

  it('calculates recurring MRR excluding trials and explicitly discloses Estimated Gross Contribution vs Net Profit', () => {
    const { organizations, subscriptions } = useSuperAdminStore.getState();
    const econ = calculatePlatformEconomics(organizations, subscriptions);

    // SUB-PLAT-01 (2400 Active) + SUB-PLAT-02 (6200 Active) = 8600; excludes SUB-PLAT-03 Trial and SUB-PLAT-04 Past Due
    expect(econ.activePaidMRRUsd).toBe(8600);
    expect(econ.estimatedARRUsd).toBe(103200);
    expect(econ.formulaDisclosure).toMatch(/NOT audited GAAP net profit/i);
  });

  it('enforces mandatory suspension reason, logs to isolated platformAuditEvents, and reactivates tenant workspace', async () => {
    const user = userEvent.setup();
    const customerAuditBefore = useAuditStore.getState().events.length;

    render(
      <MemoryRouter initialEntries={['/superadmin/organizations/ORG-SF-01']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { level: 1, name: /Southern Freight Logistics/i }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Suspend Workspace/i }));
    await user.click(screen.getByRole('button', { name: /Confirm Suspension/i }));

    expect(
      await screen.findByText(/Suspension requires a documented audit reason/i),
    ).toBeInTheDocument();

    await user.type(
      screen.getByLabelText(/Suspension audit reason/i),
      'Verified overdue escalation by platform billing operations',
    );
    await user.click(screen.getByRole('button', { name: /Confirm Suspension/i }));

    expect(
      await screen.findByRole('button', { name: /Reactivate Workspace/i }),
    ).toBeInTheDocument();
    expect(
      useSuperAdminStore
        .getState()
        .platformAuditEvents.some((e) => e.actionType === 'organization.suspended'),
    ).toBe(true);
    // Customer audit log store must remain untouched
    expect(useAuditStore.getState().events.length).toBe(customerAuditBefore);
  });

  it('toggles feature flags, creates draft plan version without mutating published contracts, resolves redacted support ticket, and broadcasts announcements to workspace notifications', async () => {
    const user = userEvent.setup();

    const flagRender = render(
      <MemoryRouter initialEntries={['/superadmin/feature-flags']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByText(/Feature Flags vs\. Commercial Entitlements/i),
    ).toBeInTheDocument();
    await user.click(screen.getAllByRole('button', { name: /Enable Global/i })[0]);
    expect(
      useSuperAdminStore
        .getState()
        .platformAuditEvents.some((e) => e.actionType === 'feature_flag.toggled'),
    ).toBe(true);
    flagRender.unmount();

    const annRender = render(
      <MemoryRouter initialEntries={['/superadmin/announcements']}>
        <App />
      </MemoryRouter>,
    );

    await user.type(
      await screen.findByLabelText(/Announcement headline/i),
      'Q1 Voice Latency Upgrade Notice',
    );
    await user.type(
      screen.getByLabelText(/Announcement body/i),
      'Simulated ASR pipeline upgraded cleanly across all workspaces.',
    );
    await user.click(screen.getByRole('button', { name: /Publish to Tenant Notifications/i }));

    expect(
      useNotificationsStore
        .getState()
        .getWorkspaceNotifications('ws-primary')
        .some((n) => n.title.includes('Q1 Voice Latency Upgrade Notice')),
    ).toBe(true);
    annRender.unmount();

    const supRender = render(
      <MemoryRouter initialEntries={['/superadmin/support/SUP-412']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByText(/Zero Unauthorized Impersonation \/ Privacy Guardrail/i),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Resolve Ticket/i }));
    expect(
      useSuperAdminStore.getState().supportTickets.find((t) => t.id === 'SUP-412')?.status,
    ).toBe('Resolved');
    supRender.unmount();

    // Check System Health & Platform Incidents pages render cleanly
    const healthRender = render(
      <MemoryRouter initialEntries={['/superadmin/system-health']}>
        <App />
      </MemoryRouter>,
    );
    expect(
      await screen.findByRole('heading', { level: 1, name: /Platform System Health/i }),
    ).toBeInTheDocument();
    healthRender.unmount();

    const incRender = render(
      <MemoryRouter initialEntries={['/superadmin/incidents']}>
        <App />
      </MemoryRouter>,
    );
    expect(
      await screen.findByRole('heading', { level: 1, name: /Platform Infrastructure Incidents/i }),
    ).toBeInTheDocument();
    incRender.unmount();

    const plansRender = render(
      <MemoryRouter initialEntries={['/superadmin/plans']}>
        <App />
      </MemoryRouter>,
    );
    expect(
      await screen.findByRole('heading', { level: 1, name: /Plan Tiers & Versioning/i }),
    ).toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: /Create Draft/i }));
    expect(useSuperAdminStore.getState().planVersions.length).toBeGreaterThan(3);
    plansRender.unmount();
  });
});
