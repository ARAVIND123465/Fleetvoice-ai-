import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import '@/i18n';
import App from '@/App';

describe('App routing and integration', () => {
  it('renders homepage sections, enterprise pricing cards, footer links, and placeholder modal', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: 'Starter' }, { timeout: 4000 }),
    ).toBeInTheDocument();

    expect(screen.getAllByRole('link', { name: 'Get Started' }).length).toBeGreaterThanOrEqual(1);
    expect(
      screen.getAllByRole('link', { name: /Explore Live Demo/i }).length,
    ).toBeGreaterThanOrEqual(1);

    expect(screen.getByRole('heading', { name: 'Professional' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Enterprise' })).toBeInTheDocument();
    expect(screen.getAllByText('Custom')).toHaveLength(3);

    expect(screen.getByRole('heading', { name: 'Legal' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Privacy Policy' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Privacy Policy' })).toBeInTheDocument();
  });

  it('respects prefers-reduced-motion cleanly', async () => {
    vi.spyOn(window, 'matchMedia').mockImplementation((query: string): MediaQueryList => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }));

    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    );

    await waitFor(
      () => {
        expect(
          screen.getByText(/Automate driver calls, coordinate logistics exceptions/i),
        ).toBeInTheDocument();
      },
      { timeout: 4000 },
    );
  });

  it('renders 404 page for unknown routes with recovery links', async () => {
    render(
      <MemoryRouter initialEntries={['/unknown-page']}>
        <App />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Route not found/i })).toBeInTheDocument();
    });
    expect(screen.getByRole('link', { name: /Back to Home/i })).toHaveAttribute('href', '/');
  });
});
