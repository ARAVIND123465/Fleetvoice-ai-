import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import '@/i18n';
import App from '@/App';

describe('Public product, solutions, integrations, pricing and demo pages', () => {
  it('navigates between implemented routes via navbar links', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/product']}>
        <App />
      </MemoryRouter>,
    );

    await waitFor(
      () => {
        expect(
          screen.getByRole('heading', {
            name: /Connect voice conversations to operational execution/i,
          }),
        ).toBeInTheDocument();
      },
      { timeout: 4000 },
    );

    const nav = screen.getByRole('navigation', { name: 'Primary navigation' });
    await user.click(within(nav).getByRole('link', { name: 'Pricing' }));
    await waitFor(
      () => {
        expect(
          screen.getByRole('heading', { name: /Custom deployment plans for every fleet/i }),
        ).toBeInTheDocument();
      },
      { timeout: 4000 },
    );
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getByText('Usage-based scoping without guesswork')).toBeInTheDocument();
  });

  it('filters integrations by category and search query and opens detail dialog', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/integrations']}>
        <App />
      </MemoryRouter>,
    );

    await waitFor(
      () => {
        expect(screen.getByText('Transport Management Sync')).toBeInTheDocument();
      },
      { timeout: 4000 },
    );

    await user.click(screen.getByRole('button', { name: 'Webhooks' }));
    expect(screen.getByText('Signed Event Webhooks')).toBeInTheDocument();
    expect(screen.queryByText('Transport Management Sync')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'All' }));
    await user.type(screen.getByRole('searchbox', { name: /Search integrations/i }), 'MCP');
    expect(screen.getByText('Logistics MCP Server Bridge')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /View Integration Details/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('supports demo scenario selection, language switching and playback controls', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/demo']}>
        <App />
      </MemoryRouter>,
    );

    await waitFor(
      () => {
        expect(screen.getByRole('button', { name: 'Vehicle breakdown' })).toBeInTheDocument();
      },
      { timeout: 4000 },
    );

    await user.click(screen.getByRole('button', { name: 'Warehouse waiting' }));
    expect(screen.getByText('MH-12')).toBeInTheDocument();
    expect(screen.getByText('SHP-4841')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'தமிழ் (Tamil)' }));
    expect(screen.getByText(/நாசிக் கிடங்குக்கு அழைக்கிறேன்/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Reset/i }));
    expect(screen.getByText(/Simulation reset/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Replay/i }));
    expect(screen.getByText(/நாசிக் கிடங்குக்கு அழைக்கிறேன்/i)).toBeInTheDocument();
  });

  it('renders Exception Management, Workflow Automation, Solutions, Fleet Intelligence, and Voice Agents', async () => {
    const routes = [
      { path: '/product/voice-agents', text: /Agent configuration preview/i },
      { path: '/product/fleet-intelligence', text: /Vehicle status and operational/i },
      { path: '/product/exception-management', text: /Choose an operational/i },
      { path: '/product/automation', text: /Inspect a simulated execution/i },
      { path: '/product/conversations', text: /Inspect simulated call/i },
      { path: '/solutions', text: /Priority dock escalation/i },
    ];

    for (const route of routes) {
      const { unmount } = render(
        <MemoryRouter initialEntries={[route.path]}>
          <App />
        </MemoryRouter>,
      );
      await waitFor(
        () => {
          expect(screen.getByText(route.text)).toBeInTheDocument();
        },
        { timeout: 4000 },
      );
      unmount();
    }
  }, 15000);
});
