import { Suspense, lazy, useState, type MouseEvent } from 'react';
import { Mic } from 'lucide-react';
import { TYPING_TOPICS } from '@/data/hero';
import { useReducedMotion, useTypewriter } from '@/hooks';
import { hasWebGLSupport } from '@/lib/theme';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { usePublicVoiceDemoTrigger } from '@/components/common/usePublicVoiceDemoTrigger';
import { HeroDashboard } from './HeroDashboard';
import { RingFallback } from './RingFallback';

const LazyRingCanvas = lazy(() => import('./RingCanvas'));

export function Hero(): JSX.Element {
  const { openDemo } = usePublicVoiceDemoTrigger();
  const reducedMotion = useReducedMotion();
  const typedText = useTypewriter({
    words: TYPING_TOPICS,
    reducedMotion,
  });

  const [tilt, setTilt] = useState<{ rotateX: number; rotateY: number }>({
    rotateX: 12,
    rotateY: -6,
  });
  const [ringPaused, setRingPaused] = useState<boolean>(false);
  const [supportsWebGL] = useState<boolean>(() => hasWebGLSupport());

  const handleMouseMove = (event: MouseEvent<HTMLElement>): void => {
    if (reducedMotion || window.innerWidth <= 860) return;
    const x = event.clientX / window.innerWidth - 0.5;
    const y = event.clientY / window.innerHeight - 0.5;
    setTilt({
      rotateX: 12 - y * 10,
      rotateY: -6 + x * 14,
    });
  };

  const handleMouseLeave = (): void => {
    if (!reducedMotion) {
      setTilt({ rotateX: 12, rotateY: -6 });
    }
  };

  return (
    <header
      id="top"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative z-10 pb-8 pt-14 text-center md:pt-16"
    >
      <div className="mx-auto max-w-[1100px] px-5">
        <h1 className="heading-grad font-display text-[clamp(38px,6.4vw,80px)] font-semibold leading-[1.06] tracking-[-0.03em]">
          <span className="sr-only">
            The best trained voice AI for fleet dispatch, delivery delays, driver check-ins, and
            breakdown calls.
          </span>
          <span aria-hidden="true">
            The best trained voice AI
            <br />
            for <span className="gradient-text inline-block min-h-[1em]">{typedText}</span>
            <span
              className={
                reducedMotion
                  ? 'hidden'
                  : 'ml-1 inline-block h-[0.84em] w-[0.06em] animate-blink bg-navy align-[-0.06em]'
              }
            />
          </span>
        </h1>

        <p className="mx-auto mb-7 mt-5 max-w-[580px] text-lg text-navy-muted">
          Automate driver calls, coordinate logistics exceptions and keep your fleet moving with
          multilingual voice AI.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => openDemo()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] border border-coral bg-coral px-5 py-2.5 text-sm font-bold text-navy shadow-sm transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy"
          >
            <Mic className="h-4 w-4" aria-hidden="true" />
            <span>Let&apos;s Talk</span>
          </button>
          <a href="#demo" className="btn-primary">
            Get Started
          </a>
          <a
            href="#call"
            className="inline-flex min-h-[44px] items-center gap-1.5 px-3 py-2 text-[15px] font-semibold text-navy underline decoration-navy/35 underline-offset-4 transition-all hover:translate-x-0.5 hover:decoration-coral-deep"
          >
            Explore Live Demo <span aria-hidden="true">→</span>
          </a>
        </div>

        <div
          className="ring-stage-container relative mt-28 pt-5 md:mt-32"
          onMouseEnter={() => setRingPaused(true)}
          onMouseLeave={() => setRingPaused(false)}
        >
          <div
            aria-hidden="true"
            className="hero-sun pointer-events-none absolute -top-12 left-1/2 -ml-[72px] h-[144px] w-[144px] animate-sun-pulse rounded-full md:-top-14 md:-ml-[95px] md:h-[190px] md:w-[190px]"
          />

          {!reducedMotion && supportsWebGL ? (
            <ErrorBoundary fallback={<RingFallback paused={ringPaused} />}>
              <Suspense fallback={<RingFallback paused={ringPaused} />}>
                <LazyRingCanvas paused={ringPaused} />
              </Suspense>
            </ErrorBoundary>
          ) : (
            <RingFallback paused={ringPaused} />
          )}

          <HeroDashboard tilt={tilt} />
        </div>

        <p className="mt-4 text-xs text-navy-muted">
          Simulated dispatch workflow · Intelligence in every mile.
        </p>
      </div>
    </header>
  );
}
