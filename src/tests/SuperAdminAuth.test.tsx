import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import '@/i18n';
import App from '@/App';
import { useAuthStore } from '@/stores/auth.store';
import { useSuperAdminStore } from '@/stores/superAdmin.store';

describe('Task 22 — Super Admin Authentication Isolation & Least-Privilege Platform RBAC', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useAuthStore.getState().signOutSimulated();
    useSuperAdminStore.getState().resetSuperAdminStore();
  });

  it('blocks unauthenticated and customer-signed-in sessions from /superadmin routes by redirecting to /superadmin/login', async () => {
    // Sign in as customer Organization Owner in customer auth store
    useAuthStore.getState().signInSimulated({
      fullName: 'Aravindhan R.',
      workEmail: 'aravindhan@fleetvoice-demo.example',
      role: 'Organization Owner',
    });

    render(
      <MemoryRouter initialEntries={['/superadmin/dashboard']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /FleetVoice SaaS Operator Sign In/i }),
    ).toBeInTheDocument();
  });

  it('signs in separately to SuperAdminLayout with distinct INTERNAL PLATFORM PORTAL identity and enforces Support Engineer restrictions', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/superadmin/login']}>
        <App />
      </MemoryRouter>,
    );

    const roleSelect = await screen.findByLabelText(/Select simulated platform role/i);
    await user.selectOptions(roleSelect, 'Support Engineer');
    await user.click(screen.getByRole('button', { name: /Enter Simulated Platform Portal/i }));

    expect(await screen.findByText(/INTERNAL PLATFORM PORTAL/i)).toBeInTheDocument();
    expect(
      await screen.findByRole('heading', { name: /Platform Operations Dashboard/i }),
    ).toBeInTheDocument();

    // Verify customer fleet/workspace switcher from /app never mounts inside /superadmin
    expect(screen.queryByLabelText(/Switch workspace/i)).not.toBeInTheDocument();

    // Attempt restricted route as Support Engineer via role switcher or route
    await user.click(screen.getByRole('link', { name: /Feature Flags/i }));
    expect(await screen.findByText(/Platform RBAC Restricted/i)).toBeInTheDocument();
  });
});
