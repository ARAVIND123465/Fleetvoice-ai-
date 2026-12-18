import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import '@/i18n';
import App from '@/App';
import { canRoleAccessRoute } from '@/config/permissions';
import { SUBSCRIPTION_PLANS } from '@/data/subscriptionPlans.mock';
import {
  checkFeatureEntitlement,
  hasBillingPermission,
  mapOrgRoleToBillingRole,
} from '@/services/entitlement.service';
import { useAuthStore } from '@/stores/auth.store';
import { useBillingStore } from '@/stores/billing.store';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { useSubscriptionStore } from '@/stores/subscription.store';
import { useWorkspaceStore } from '@/stores/workspace.store';

function seedAuth(role: 'Organization Owner' | 'Viewer' = 'Organization Owner'): void {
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

describe('Task 19 — Billing RBAC Permissions, Plan Entitlements & Non-Blocking Operational Safety', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useOnboardingStore.getState().resetOnboarding();
    useSubscriptionStore.getState().resetSubscriptionStore();
    useBillingStore.getState().resetBillingStore();
    useWorkspaceStore.getState().setActiveWorkspace('ws-primary');
    seedAuth('Organization Owner');
  });

  it('enforces permission matrix across all 6 billing roles and tier feature gates cleanly', () => {
    expect(hasBillingPermission('Billing Administrator', 'manage:subscription')).toBe(true);
    expect(hasBillingPermission('Finance Viewer', 'view:invoices')).toBe(true);
    expect(hasBillingPermission('Finance Viewer', 'manage:subscription')).toBe(false);
    expect(hasBillingPermission('Operations Manager', 'view:usage')).toBe(true);
    expect(hasBillingPermission('Operations Manager', 'view:invoices')).toBe(false);
    expect(hasBillingPermission('Standard Member', 'view:subscription')).toBe(false);
    expect(mapOrgRoleToBillingRole('Analyst')).toBe('Finance Viewer');

    // Tier feature entitlements
    expect(
      checkFeatureEntitlement(SUBSCRIPTION_PLANS.starter.entitlements, 'knowledgeBaseRag').allowed,
    ).toBe(false);
    expect(
      checkFeatureEntitlement(SUBSCRIPTION_PLANS.professional.entitlements, 'knowledgeBaseRag')
        .allowed,
    ).toBe(true);
    expect(
      checkFeatureEntitlement(SUBSCRIPTION_PLANS.professional.entitlements, 'mcpConnectorStudio')
        .allowed,
    ).toBe(false);
    expect(
      checkFeatureEntitlement(SUBSCRIPTION_PLANS.enterprise.entitlements, 'mcpConnectorStudio')
        .allowed,
    ).toBe(true);

    // Route-level restrictions: Viewers & Dispatchers cannot access /app/billing routes
    expect(canRoleAccessRoute('Viewer', '/app/billing')).toBe(false);
    expect(canRoleAccessRoute('Dispatcher', '/app/billing/invoices')).toBe(false);
    expect(canRoleAccessRoute('Dispatcher', '/app/incidents')).toBe(true);
  });

  it('restricts mutating billing actions for Finance Viewer via BillingSettings mock role selector', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/app/billing/settings']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Organization Billing Profile & Roles/i }),
    ).toBeInTheDocument();

    const roleSelect = screen.getByLabelText(/Preview billing role permission/i);
    await user.selectOptions(roleSelect, 'Finance Viewer');

    expect(
      await screen.findByText(/Action Restricted for Mock Role: Finance Viewer/i),
    ).toBeInTheDocument();
  });

  it('shows feature upgrade notice without blocking critical incidents on lower tier', async () => {
    useWorkspaceStore.getState().setActiveWorkspace('ws-coldchain'); // Trial Starter tier

    render(
      <MemoryRouter initialEntries={['/app/billing/usage/ai']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByText(/Preview Feature Requires Professional\+ Plan/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Critical operational workflows remain accessible/i),
    ).toBeInTheDocument();
  });

  it('blocks /app/billing route UI when signed in as Viewer role', async () => {
    seedAuth('Viewer');

    render(
      <MemoryRouter initialEntries={['/app/billing']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Access restricted for/i }),
    ).toBeInTheDocument();
  });
});
