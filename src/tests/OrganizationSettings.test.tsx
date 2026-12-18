import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import '@/i18n';
import App from '@/App';
import { redactSensitiveValue, validateLogoPreviewFile } from '@/services/mockOrganization.service';
import { useAuthStore } from '@/stores/auth.store';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { useOrganizationStore } from '@/stores/organization.store';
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

describe('Task 20 — Organization Settings, Departments, Branches, Logo Validation, Ownership Transfer & Redaction', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useOnboardingStore.getState().resetOnboarding();
    useOrganizationStore.getState().resetOrganizationStore();
    useTeamStore.getState().resetTeamStore();
    useWorkspaceStore.getState().setActiveWorkspace('ws-primary');
    seedAuth();
  });

  it('prevents archiving departments with active dependencies until members are transferred', async () => {
    // DEPT-DISP has MEM-104 active
    const blocked = useTeamStore.getState().archiveDepartment('DEPT-DISP', 'Aravindhan R.');
    expect(blocked.ok).toBe(false);
    expect(blocked.error).toMatch(/Transfer or reassign them before archiving/i);

    // Transfer DEPT-ANL member (MEM-108 Vinay) out -> archive DEPT-ANL succeeds cleanly
    useTeamStore.getState().transferMembersToDepartment('DEPT-ANL', 'DEPT-ADMIN', 'Aravindhan R.');
    const archived = useTeamStore.getState().archiveDepartment('DEPT-ANL', 'Aravindhan R.');
    expect(archived.ok).toBe(true);
  });

  it('validates logo file type/size, updates workspace settings isolatedly, redacts activity logs, and blocks transfer to suspended owners', async () => {
    const user = userEvent.setup();

    expect(validateLogoPreviewFile({ type: 'application/pdf', sizeBytes: 1000 }).valid).toBe(false);
    expect(validateLogoPreviewFile({ type: 'image/png', sizeBytes: 2_500_000 }).valid).toBe(false);
    expect(validateLogoPreviewFile({ type: 'image/png', sizeBytes: 120_000 }).valid).toBe(true);

    // Redaction check
    const redacted = redactSensitiveValue(
      'Invited dispatchlead@southernfreight.example with key sk-test123456',
    );
    expect(redacted).not.toContain('dispatchlead@');
    expect(redacted).toContain('di****@southernfreight.example');
    expect(redacted).toContain('[REDACTED_SECRET]');

    // Ownership transfer guard: MEM-108 is Suspended -> blocked!
    const badTransfer = useTeamStore.getState().executeSimulatedOwnershipTransfer({
      workspaceId: 'ws-primary',
      fromMemberId: 'MEM-101',
      toMemberId: 'MEM-108',
    });
    expect(badTransfer.ok).toBe(false);
    expect(badTransfer.error).toMatch(/while status is "Suspended"/i);

    // Update Workspace Settings in UI -> only ws-primary changes
    render(
      <MemoryRouter initialEntries={['/app/settings/workspace']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Workspace Preferences/i }),
    ).toBeInTheDocument();

    const wsNameInput = screen.getByLabelText(/Workspace settings name/i);
    await user.clear(wsNameInput);
    await user.type(wsNameInput, 'South Corridor HQ Updated');
    await user.click(screen.getByRole('button', { name: /Save Workspace Settings/i }));

    expect(
      (await screen.findAllByText(/South Corridor HQ Updated/i)).length,
    ).toBeGreaterThanOrEqual(2);
    const primaryWs = useWorkspaceStore.getState().workspaces.find((w) => w.id === 'ws-primary');
    const secondWs = useWorkspaceStore
      .getState()
      .workspaces.find((w) => w.id === 'ws-west-freight');
    expect(primaryWs?.workspaceName).toBe('South Corridor HQ Updated');
    expect(secondWs?.workspaceName).toBe('West Hub Dispatch');
  });
});
