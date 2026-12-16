import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { SavingsEstimator } from '@/components/SavingsEstimator';
import { calculateSavings } from '@/lib/estimator';

describe('SavingsEstimator', () => {
  it('computes monthly hours freed accurately', () => {
    expect(
      calculateSavings({
        callsPerDay: 400,
        minutesPerCall: 3,
        aiSharePercent: 60,
      }),
    ).toEqual({
      monthlyHoursFreed: 312,
      equivalentShifts: 39,
    });
  });

  it('updates live hours when a slider moves via keyboard', async () => {
    const user = userEvent.setup();
    render(<SavingsEstimator />);

    expect(screen.getByTestId('monthly-hours')).toHaveTextContent('312');

    const callsSlider = screen.getByRole('slider', { name: /Calls per day/i });
    callsSlider.focus();
    await user.keyboard('{ArrowRight}');

    // 450 calls * 3 min * 60% / 60 * 26 = 351 hrs
    expect(screen.getByTestId('monthly-hours')).toHaveTextContent('351');
  });
});
