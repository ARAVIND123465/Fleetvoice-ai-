import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import '@/i18n';
import App from '@/App';
import { useAuthStore } from '@/stores/auth.store';
import { useBillingStore } from '@/stores/billing.store';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { useSubscriptionStore } from '@/stores/subscription.store';
import { useUsageStore } from '@/stores/usage.store';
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

describe('Task 19 — Plan Comparison, 6-Step Plan Change Wizard & Subscription Lifecycle', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useOnboardingStore.getState().resetOnboarding();
    useSubscriptionStore.getState().resetSubscriptionStore();
    useUsageStore.getState().resetUsageStore();
    useBillingStore.getState().resetBillingStore();
    useWorkspaceStore.getState().setActiveWorkspace('ws-primary');
    seedAuth();
  });

  it('displays Custom pricing tiers cleanly and completes 6-step Starter downgrade wizard with warning', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/app/billing/plans']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Compare Custom Deployment Plans/i }),
    ).toBeInTheDocument();

    // Custom pricing labels preserved across Starter/Professional/Enterprise
    expect(screen.getAllByText('Custom').length).toBeGreaterThanOrEqual(3);

    // Toggle cycle preview to Annual
    await user.click(screen.getByRole('button', { name: /^Annual$/i }));
    expect(screen.getAllByText(/\(Annual cycle preview\)/i).length).toBeGreaterThanOrEqual(3);

    // Click Request Downgrade (to Starter, since ws-primary defaults to Professional)
    await user.click(screen.getByRole('button', { name: /Request Downgrade/i }));

    expect(screen.getByText(/Step 1 of 6 · Simulated Plan Change/i)).toBeInTheDocument();

    // Advance Steps 1 -> 2 -> 3 -> 4 (Step 4 shows Allowance Changes / Downgrade limit warnings)
    await user.click(screen.getByRole('button', { name: /Continue/i }));
    await user.click(screen.getByRole('button', { name: /Continue/i }));
    await user.click(screen.getByRole('button', { name: /Continue/i }));

    // ws-primary uses 4,680 voice minutes > Starter's 1,500 min limit -> shows warning without deleting records
    expect(
      await screen.findByText(/Downgrade Resource Limit Warning \(Existing Records Preserved\)/i),
    ).toBeInTheDocument();

    // Advance Steps 4 -> 5 -> 6 and Apply
    await user.click(screen.getByRole('button', { name: /Continue/i }));
    await user.click(screen.getByRole('button', { name: /Continue/i }));
    await user.click(screen.getByRole('button', { name: /Apply Simulated Plan Change/i }));

    const sub = useSubscriptionStore
      .getState()
      .subscriptions.find((s) => s.workspaceId === 'ws-primary');
    expect(sub?.planId).toBe('starter');
    expect(sub?.billingCycle).toBe('Annual');
    expect(useSubscriptionStore.getState().changeHistory.length).toBe(1);
  });

  it('requires confirmation modals for Pause and Cancellation Schedule and supports Reactivation', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/app/billing/subscription']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /Subscription Lifecycle Management/i }),
    ).toBeInTheDocument();

    // Pause confirmation flow
    await user.click(screen.getByRole('button', { name: /Pause Subscription/i }));
    expect(
      await screen.findByRole('heading', { name: /Confirm Simulated Subscription Pause/i }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Confirm Pause/i }));

    let sub = useSubscriptionStore
      .getState()
      .subscriptions.find((s) => s.workspaceId === 'ws-primary');
    expect(sub?.status).toBe('Paused');

    // Reactivate subscription
    await user.click(await screen.findByRole('button', { name: /Reactivate Subscription/i }));
    sub = useSubscriptionStore.getState().subscriptions.find((s) => s.workspaceId === 'ws-primary');
    expect(sub?.status).toBe('Active');

    // Schedule cancellation confirmation flow
    await user.click(screen.getByRole('button', { name: /Schedule Cancellation/i }));
    expect(
      await screen.findByRole('heading', { name: /Confirm Simulated Cancellation Schedule/i }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Confirm Cancellation Schedule/i }));

    sub = useSubscriptionStore.getState().subscriptions.find((s) => s.workspaceId === 'ws-primary');
    expect(sub?.status).toBe('Cancellation scheduled');
  });
});
