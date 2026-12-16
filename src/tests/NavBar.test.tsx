import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { NavBar } from '@/components/NavBar';

describe('NavBar', () => {
  it('opens dropdowns, navigates via keyboard, and closes on Escape or outside click', async () => {
    const user = userEvent.setup();
    const onOpenPlaceholder = vi.fn();

    render(
      <MemoryRouter initialEntries={['/integrations']}>
        <div>
          <NavBar onOpenPlaceholder={onOpenPlaceholder} />
          <div data-testid="outside">Outside area</div>
        </div>
      </MemoryRouter>,
    );

    // Active route state on /integrations
    expect(screen.getByRole('link', { name: 'Integrations' })).toHaveAttribute(
      'aria-current',
      'page',
    );

    const productBtn = screen.getByRole('button', { name: 'Product' });
    await user.click(productBtn);

    expect(productBtn).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('menu', { name: /Product submenu/i })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /Voice AI Agents/i })).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(productBtn).toHaveAttribute('aria-expanded', 'false');
    expect(productBtn).toHaveFocus();

    const resourcesBtn = screen.getByRole('button', { name: 'Resources' });
    await user.click(resourcesBtn);
    expect(screen.getByRole('menu', { name: /Resources submenu/i })).toBeInTheDocument();

    await user.click(screen.getByTestId('outside'));
    expect(resourcesBtn).toHaveAttribute('aria-expanded', 'false');

    await user.click(resourcesBtn);
    await user.click(screen.getByRole('menuitem', { name: /Documentation/i }));
    expect(onOpenPlaceholder).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Documentation' }),
    );
  });

  it('opens mobile Sheet navigation and triggers Sign In placeholder', async () => {
    const user = userEvent.setup();
    const onOpenPlaceholder = vi.fn();
    render(
      <MemoryRouter initialEntries={['/']}>
        <NavBar onOpenPlaceholder={onOpenPlaceholder} />
      </MemoryRouter>,
    );

    const menuButton = screen.getByRole('button', { name: /Open navigation menu/i });
    await user.click(menuButton);

    expect(screen.getByText('Voice AI for Logistics Operations.')).toBeInTheDocument();
    const signInButtons = screen.getAllByRole('button', { name: 'Sign In' });
    await user.click(signInButtons[signInButtons.length - 1]);

    expect(onOpenPlaceholder).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Sign In to FleetVoice AI' }),
    );
  });
});
