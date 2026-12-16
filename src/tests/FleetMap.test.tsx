import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { FleetMap } from '@/components/FleetMap';

describe('FleetMap', () => {
  it('switches vehicles, opens simulated incident details, and closes cleanly', async () => {
    const user = userEvent.setup();
    render(<FleetMap />);

    const viewDetailsBtn = screen.getByRole('button', { name: /View Incident Details/i });
    expect(viewDetailsBtn).toHaveAttribute('aria-expanded', 'false');
    expect(
      screen.queryByRole('region', { name: /Simulated incident details/i }),
    ).not.toBeInTheDocument();

    // Select KA-01 breakdown vehicle button
    const ka01Btn = screen.getByRole('button', {
      name: /Focus KA-01 \(Breakdown\) on fleet map/i,
    });
    await user.click(ka01Btn);

    expect(screen.getByRole('region', { name: /Simulated incident details/i })).toBeInTheDocument();
    expect(screen.getByText(/Ticket #SIM-402 logged/i)).toBeInTheDocument();

    // Switch to TN-09 delayed vehicle
    const tn09Btn = screen.getByRole('button', {
      name: /Focus TN-09 \(Delayed\) on fleet map/i,
    });
    await user.click(tn09Btn);
    expect(screen.getByText(/Near Krishnagiri Toll/i)).toBeInTheDocument();

    const closeButton = screen.getByRole('button', { name: /Close simulated incident details/i });
    await user.click(closeButton);

    await waitFor(() => {
      expect(
        screen.queryByRole('region', { name: /Simulated incident details/i }),
      ).not.toBeInTheDocument();
    });
  });
});
