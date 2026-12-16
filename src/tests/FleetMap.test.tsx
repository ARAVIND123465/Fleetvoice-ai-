import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { FleetMap } from '@/components/FleetMap';

describe('FleetMap', () => {
  it('opens and closes simulated incident details when pin or View Incident Details is clicked', async () => {
    const user = userEvent.setup();
    render(<FleetMap />);

    const pinButton = screen.getByRole('button', {
      name: /View simulated breakdown incident details for KA-01/i,
    });
    expect(pinButton).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByRole('button', { name: /View Incident Details/i })).toBeInTheDocument();
    expect(
      screen.queryByRole('region', { name: /Simulated incident details/i }),
    ).not.toBeInTheDocument();

    await user.click(pinButton);

    expect(pinButton).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('region', { name: /Simulated incident details/i })).toBeInTheDocument();
    expect(screen.getByText(/Ticket #SIM-402 logged/i)).toBeInTheDocument();

    const closeButton = screen.getByRole('button', { name: /Close simulated incident details/i });
    await user.click(closeButton);

    expect(pinButton).toHaveAttribute('aria-expanded', 'false');
    await waitFor(() => {
      expect(
        screen.queryByRole('region', { name: /Simulated incident details/i }),
      ).not.toBeInTheDocument();
    });
  });
});
