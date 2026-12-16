import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useCountUp, useReducedMotion, useTypewriter } from '@/hooks';

describe('custom hooks', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('useTypewriter returns the first word immediately under reduced motion', () => {
    const { result } = renderHook(() =>
      useTypewriter({
        words: ['fleet dispatch', 'delivery delays'],
        reducedMotion: true,
      }),
    );

    expect(result.current).toBe('fleet dispatch');
  });

  it('useTypewriter deletes and types the next word when motion is enabled', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() =>
      useTypewriter({
        words: ['ab', 'cd'],
        typeSpeedMs: 50,
        deleteSpeedMs: 25,
        pauseMs: 100,
        reducedMotion: false,
      }),
    );

    expect(result.current).toBe('ab');

    act(() => {
      vi.advanceTimersByTime(100); // start deleting
    });
    act(() => {
      vi.advanceTimersByTime(25); // delete 'b'
    });
    expect(result.current).toBe('a');

    act(() => {
      vi.advanceTimersByTime(25); // delete 'a'
    });
    expect(result.current).toBe('');
  });

  it('useCountUp returns target immediately when reducedMotion is true', () => {
    const { result } = renderHook(() =>
      useCountUp({ target: 82, start: false, reducedMotion: true }),
    );
    expect(result.current).toBe(82);
  });

  it('useReducedMotion reads matchMedia preference', () => {
    vi.spyOn(window, 'matchMedia').mockImplementation((query: string): MediaQueryList => ({
      matches: true,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }));

    const { result } = renderHook(() => useReducedMotion());
    expect(result.current).toBe(true);
  });
});
