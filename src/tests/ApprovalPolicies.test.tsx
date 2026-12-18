import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import '@/i18n';
import App from '@/App';
import { useApprovalsStore } from '@/stores/approvals.store';
import { useAuthStore } from '@/stores/auth.store';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { useOrganizationStore } from '@/stores/organization.store';
import { useSettingsStore } from '@/stores/settings.store';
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

describe('Task 20 — Approval Policies, Self-Approval Guard, Security Previews & Mandatory Notification Locks', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useOnboardingStore.getState().resetOnboarding();
    useOrganizationStore.getState().resetOrganizationStore();
    useSettingsStore.getState().resetSettingsStore();
    useApprovalsStore.getState().resetApprovalsStore();
    useWorkspaceStore.getState().setActiveWorkspace('ws-primary');
    seedAuth();
  });

  it('validates multi-stage approval policy creation and blocks self-approval in Approval Center', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/app/settings/approval-policies']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Approval Policy Management/i }),
    ).toBeInTheDocument();

    // Attempt to disable self-approval restriction -> blocked cleanly
    await user.type(screen.getByLabelText(/Approval policy name/i), 'Emergency Reroute Policy');
    await user.click(
      screen.getByLabelText(/Enforce separation of duties \(prevent self-approval\)/i),
    );
    await user.click(screen.getByRole('button', { name: /Save Simulated Approval Policy/i }));
    expect(
      await screen.findByText(/Separation of duties requires self-approval to remain disabled/i),
    ).toBeInTheDocument();

    // Re-enable and save multi-stage policy cleanly
    await user.click(
      screen.getByLabelText(/Enforce separation of duties \(prevent self-approval\)/i),
    );
    await user.selectOptions(screen.getByLabelText(/Approval stage mode/i), 'Multi-stage');
    await user.click(screen.getByRole('button', { name: /Save Simulated Approval Policy/i }));
    expect(
      await screen.findByText(/Created simulated approval policy "Emergency Reroute Policy"/i),
    ).toBeInTheDocument();

    // Integration check with Approval Center: requester cannot self-approve own request
    const createdReq = useApprovalsStore.getState().createApprovalRequest('ws-primary', {
      region: 'Tamil Nadu',
      category: 'Replacement vehicle assignment',
      priority: 'High',
      title: 'Self-approval test request',
      description: 'Test separation of duties',
      relatedIncidentId: 'INC-904',
      relatedShipmentId: 'SHP-4812',
      relatedRecoveryPlanId: null,
      relatedConversationId: null,
      requestedAction: 'Assign standby truck',
      businessJustification: 'Corridor delay protection',
      supportingRecords: ['INC-904'],
      requestedBy: 'Aravindhan R.',
      assignedApprover: 'Aravindhan R.',
      allowedApproverRoles: ['Organization Owner', 'Operations Manager'],
      requestedTimestamp: 'Just now',
      deadlineTimestamp: '17:00 IST',
      remainingMinutesToDeadline: 30,
      estimatedCostInr: 4000,
      operationalImpact: 'Low',
      risksAndDependencies: [],
    });

    const selfApproveRes = useApprovalsStore.getState().decideApproval({
      approvalId: createdReq.id,
      action: 'Approved',
      decidedBy: 'Aravindhan R.',
      role: 'Organization Owner',
      reasonOrNote: 'Attempting self approval',
    });
    expect(selfApproveRes.ok).toBe(false);
    expect(selfApproveRes.error).toMatch(/prevents self-approval/i);
  });

  it('prevents muting mandatory critical notification rules and blocks private keys in SSO config', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/app/settings/notifications']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Organization Notification Preferences/i }),
    ).toBeInTheDocument();

    const criticalInAppCheckbox = screen.getByLabelText('Critical incidents inApp');
    await user.click(criticalInAppCheckbox);
    expect(
      await screen.findByText(/is a mandatory critical operational rule/i),
    ).toBeInTheDocument();

    // SSO private key guard check
    const ssoRes = useSettingsStore
      .getState()
      .updateSSOConfig(
        'SSO-1',
        { organizationDomainPlaceholder: '-----BEGIN PRIVATE KEY-----' },
        'Aravindhan R.',
      );
    expect(ssoRes.ok).toBe(false);
    expect(ssoRes.error).toMatch(/Do NOT enter private keys/i);
  });

  it('renders Security Center & Sessions simulation cleanly and revokes other devices', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/app/profile/sessions']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Simulated Sessions & Devices/i }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Simulate Sign-Out Other Devices/i }));
    expect(
      await screen.findByText(/Simulated sign-out executed across other demonstration sessions/i),
    ).toBeInTheDocument();

    const revokedSessions = useSettingsStore
      .getState()
      .sessions.filter((s) => s.status === 'Revoked (Simulated)');
    expect(revokedSessions.length).toBeGreaterThanOrEqual(2);
  });
});
