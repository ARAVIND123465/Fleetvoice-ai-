import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import '@/i18n';
import App from '@/App';
import { useAuditStore } from '@/stores/audit.store';
import { useAuthStore } from '@/stores/auth.store';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { usePermissionsStore } from '@/stores/permissions.store';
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

describe('Task 21 — Audit RBAC Enforcement, Security Monitoring, Governance Preferences & Specialized Inspectors', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useOnboardingStore.getState().resetOnboarding();
    usePermissionsStore.getState().resetPermissionsStore();
    useAuditStore.getState().resetAuditStore();
    useWorkspaceStore.getState().setActiveWorkspace('ws-primary');
  });

  it('denies /app/audit-logs to Viewer role and /app/audit-logs/security to Dispatcher role', async () => {
    seedAuth('Viewer');

    const { unmount } = render(
      <MemoryRouter initialEntries={['/app/audit-logs']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByText(/Your active role does not have permission/i),
    ).toBeInTheDocument();

    unmount();
    seedAuth('Dispatcher');

    render(
      <MemoryRouter initialEntries={['/app/audit-logs/security']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByText(/Your active role does not have permission/i),
    ).toBeInTheDocument();
  });

  it('allows Organization Owner to inspect security events, update governance preferences, and open voice/workflow/integration/approval/data-access inspectors', async () => {
    const user = userEvent.setup();
    seedAuth('Organization Owner');

    const { unmount } = render(
      <MemoryRouter initialEntries={['/app/audit-logs/security']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Security Event Monitoring/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Privacy & Scope Guard:/i)).toBeInTheDocument();

    unmount();

    const govRender = render(
      <MemoryRouter initialEntries={['/app/audit-logs/governance']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Audit Retention & Redaction Policies/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/does NOT claim SOC 2, ISO 27001, GDPR, or HIPAA certifications/i),
    ).toBeInTheDocument();

    const retentionSelect = screen.getByLabelText(/Audit trail retention days/i);
    await user.selectOptions(retentionSelect, '1095');
    expect(
      useAuditStore.getState().governanceSettings.find((g) => g.workspaceId === 'ws-primary')
        ?.auditRetentionDays,
    ).toBe(1095);

    govRender.unmount();

    for (const [route, heading] of [
      ['/app/audit-logs/voice-agents', /Voice Agent Activity & Tool Audit/i],
      ['/app/audit-logs/workflows', /Workflow Automation Audit Trail/i],
      ['/app/audit-logs/integrations', /Integrations & MCP Audit Trail/i],
      ['/app/audit-logs/approvals', /Approval Decision Audit/i],
      ['/app/audit-logs/data-access', /Sensitive Data Access Audit/i],
      ['/app/audit-logs/exports', /Export Audit Records/i],
    ] as const) {
      const r = render(
        <MemoryRouter initialEntries={[route]}>
          <App />
        </MemoryRouter>,
      );
      expect(await screen.findByRole('heading', { name: heading })).toBeInTheDocument();
      r.unmount();
    }
  });
});
