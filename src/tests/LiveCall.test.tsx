import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import i18n from '@/i18n';
import { LiveCall } from '@/components/LiveCall';

describe('LiveCall', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
  });

  it('renders language tabs, simulated badges, replay button, and logistics outcomes', () => {
    render(<LiveCall />);

    expect(screen.getByRole('tab', { name: 'English' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'தமிழ் (Tamil)' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'हिन्दी (Hindi)' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'ಕನ್ನಡ (Kannada)' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Replay Conversation/i })).toBeInTheDocument();

    expect(screen.getByText('Driver & shipment SHP-4812 verified')).toBeInTheDocument();
    expect(screen.getByText('Breakdown reported & Salem depot notified')).toBeInTheDocument();
    expect(screen.getByText('Revised delivery ETA sent to customer')).toBeInTheDocument();
    expect(screen.getByText('Dispatcher notified & recovery approved')).toBeInTheDocument();
  });

  it('switches language when another tab is clicked', async () => {
    const user = userEvent.setup();
    render(<LiveCall />);

    const tamilTab = screen.getByRole('tab', { name: 'தமிழ் (Tamil)' });
    await user.click(tamilTab);

    expect(tamilTab).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText(/Simulated conversation · தமிழ் \(Tamil\)/)).toBeInTheDocument();
  });
});
