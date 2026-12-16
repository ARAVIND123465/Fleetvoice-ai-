import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import '@/i18n';
import App from '@/App';
import { useOnboardingStore } from '@/stores/onboarding.store';

describe('Enterprise Company Onboarding Flow', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useOnboardingStore.getState().resetOnboarding();
  });

  it('prevents skipping required steps and redirects to earliest incomplete step', async () => {
    render(
      <MemoryRouter initialEntries={['/onboarding/review']}>
        <App />
      </MemoryRouter>,
    );

    await waitFor(
      () => {
        expect(
          screen.getByRole('heading', { name: /Tell us about your company/i }),
        ).toBeInTheDocument();
      },
      { timeout: 4000 },
    );
  });

  it('validates company profile, auto-generates workspace slug, and rejects reserved slugs', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/onboarding/company']}>
        <App />
      </MemoryRouter>,
    );

    await screen.findByRole('heading', { name: /Tell us about your company/i }, { timeout: 4000 });

    // Submit empty form to assert validation errors
    await user.click(screen.getByRole('button', { name: /Continue/i }));
    expect(
      await screen.findByText(/Enter your company name \(at least 2 characters\)/i),
    ).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Company name/i), 'Apex Freight');
    const slugInput = screen.getByLabelText(/Workspace URL slug/i) as HTMLInputElement;
    expect(slugInput.value).toBe('apex-freight');

    // Reserved slug check
    await user.clear(slugInput);
    await user.type(slugInput, 'fleetvoice');
    await user.type(screen.getByLabelText(/Business email/i), 'ops@apexfreight.example');
    await user.type(screen.getByLabelText(/Business phone number/i), '+91 98765 43210');
    await user.type(screen.getByLabelText(/^State$/i), 'Tamil Nadu');
    await user.type(screen.getByLabelText(/^City$/i), 'Salem');

    await user.click(screen.getByRole('button', { name: /Continue/i }));
    expect(await screen.findByText(/reserved in this simulated directory/i)).toBeInTheDocument();

    // Valid slug advances to Fleet Configuration
    await user.clear(slugInput);
    await user.type(slugInput, 'apex-freight');
    await user.click(screen.getByRole('button', { name: /Continue/i }));

    expect(
      await screen.findByRole(
        'heading',
        { name: /Configure your fleet profile/i },
        { timeout: 4000 },
      ),
    ).toBeInTheDocument();
  });

  it('configures fleet, voice languages & use cases, team duplicate checks, integrations, and review edit', async () => {
    const user = userEvent.setup();

    // Pre-complete Step 01 via store to start cleanly at Fleet Configuration
    useOnboardingStore.getState().setCompanyProfile(
      {
        companyName: 'Apex Freight',
        workspaceName: 'Apex Freight Operations',
        workspaceSlug: 'apex-freight',
        industryType: 'Fleet operator',
        website: '',
        businessEmail: 'ops@apexfreight.example',
        businessPhone: '+91 98765 43210',
        country: 'India',
        state: 'Tamil Nadu',
        city: 'Salem',
        timeZone: 'Asia/Kolkata (IST, UTC+05:30)',
        companySize: '11–50 employees',
      },
      true,
    );

    render(
      <MemoryRouter initialEntries={['/onboarding/fleet']}>
        <App />
      </MemoryRouter>,
    );

    await screen.findByRole(
      'heading',
      { name: /Configure your fleet profile/i },
      { timeout: 4000 },
    );
    await user.click(screen.getByRole('radio', { name: /Mixed fleet/i }));
    await user.click(screen.getByRole('button', { name: /Continue/i }));

    // Step 03: Voice AI Preferences
    await screen.findByRole('heading', { name: /Set up Voice AI preferences/i }, { timeout: 4000 });
    await user.click(screen.getByRole('checkbox', { name: /Hindi/i }));
    await user.click(screen.getByRole('checkbox', { name: /Warehouse coordination/i }));
    await user.click(screen.getByRole('button', { name: /Continue/i }));

    // Step 04: Team Setup & duplicate email validation
    await screen.findByRole('heading', { name: /Prepare team invitations/i }, { timeout: 4000 });
    await user.type(screen.getByLabelText(/Team member email/i), 'dispatch@apex.example');
    await user.click(screen.getByRole('button', { name: /Add Invitation/i }));
    expect(await screen.findByText('dispatch@apex.example')).toBeInTheDocument();

    // Duplicate email rejected
    await user.type(screen.getByLabelText(/Team member email/i), 'dispatch@apex.example');
    await user.click(screen.getByRole('button', { name: /Add Invitation/i }));
    expect(await screen.findByText(/already been added/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^Continue$/i }));

    // Step 05: Integrations
    await screen.findByRole(
      'heading',
      { name: /Select integration preferences/i },
      { timeout: 4000 },
    );
    await user.click(screen.getByRole('button', { name: /Webhooks/i }));
    expect(screen.getByText('Signed Event Webhooks')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Continue to Review/i }));

    // Step 06: Review & Edit preservation
    await screen.findByRole('heading', { name: /Review and launch workspace/i }, { timeout: 4000 });
    expect(screen.getByText('Apex Freight')).toBeInTheDocument();
    expect(screen.getByText(/Mixed fleet/i)).toBeInTheDocument();
    expect(screen.getByText('dispatch@apex.example')).toBeInTheDocument();

    // Simulated workspace creation
    await user.click(screen.getByRole('button', { name: /Create Workspace/i }));
    expect(
      await screen.findByText(/Your fleet is ready for a/i, {}, { timeout: 6000 }),
    ).toBeInTheDocument();
  }, 15000);

  it('restores non-sensitive draft from localStorage and routes simulated email verification', () => {
    useOnboardingStore.getState().setCompanyProfile(
      {
        companyName: 'Cauvery Transport',
        workspaceName: 'Cauvery Ops',
        workspaceSlug: 'cauvery-ops',
        industryType: 'Transportation company',
        country: 'India',
        state: 'Karnataka',
        city: 'Bengaluru',
        timeZone: 'Asia/Kolkata (IST, UTC+05:30)',
        companySize: '51–200 employees',
      },
      true,
    );

    // Clear in-memory state and restore from localStorage
    useOnboardingStore.setState({
      companyProfile: { companyName: '' },
      completedSteps: [],
    });
    const restored = useOnboardingStore.getState().restoreDraft();
    expect(restored).toBe(true);
    expect(useOnboardingStore.getState().companyProfile.workspaceSlug).toBe('cauvery-ops');

    // Incomplete onboarding resumes at fleet
    const nextRoute = useOnboardingStore.getState().simulateEmailVerification();
    expect(nextRoute).toBe('/onboarding/fleet');

    // Completed onboarding routes to workspace preview
    useOnboardingStore.getState().completeOnboarding();
    const completedRoute = useOnboardingStore.getState().simulateEmailVerification();
    expect(completedRoute).toBe('/workspace-preview');
  });
});
