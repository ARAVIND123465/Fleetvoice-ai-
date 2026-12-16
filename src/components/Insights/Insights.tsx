import { Suspense, lazy } from 'react';
import { Link } from 'react-router-dom';
import {
  AI_RESOLUTION_SAMPLE_PERCENT,
  STACK_INTEGRATIONS,
  SUPPORTED_LANGUAGE_COUNT,
} from '@/data/insights';
import { useCountUp, useInView, useReducedMotion } from '@/hooks';
import { cn } from '@/lib/utils';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { Reveal } from '@/components/common/Reveal';
import { TiltCard } from '@/components/common/TiltCard';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/buttonVariants';

const LazyWeeklyCallsChart = lazy(() =>
  import('./InsightsCharts').then((mod) => ({ default: mod.WeeklyCallsChart })),
);
const LazyResolutionDonutChart = lazy(() =>
  import('./InsightsCharts').then((mod) => ({ default: mod.ResolutionDonutChart })),
);

function ChartSkeleton(): JSX.Element {
  return (
    <div aria-hidden="true" className="mt-5 h-[210px] w-full animate-pulse rounded-xl bg-frost" />
  );
}

export function Insights(): JSX.Element {
  const reducedMotion = useReducedMotion();
  const [sectionRef, isInView] = useInView<HTMLElement>({ threshold: 0.2 });

  const resolvedPercent = useCountUp({
    target: AI_RESOLUTION_SAMPLE_PERCENT,
    start: isInView,
    reducedMotion,
  });

  const languageCount = useCountUp({
    target: SUPPORTED_LANGUAGE_COUNT,
    start: isInView,
    durationMs: 900,
    reducedMotion,
  });

  return (
    <section id="data" ref={sectionRef} className="section-shell bg-grad-light text-navy">
      <div className="mx-auto max-w-[1100px] px-5">
        <div className="mb-3 flex flex-wrap items-center gap-2.5">
          <span className="text-xs font-bold uppercase tracking-[0.13em] text-navy-muted">
            Fleet Intelligence
          </span>
          <Badge>Illustrative sample data</Badge>
        </div>

        <Reveal>
          <h2 className="heading-grad font-display text-[clamp(30px,4.8vw,54px)] font-semibold leading-[1.06] tracking-[-0.03em]">
            Turn conversations into operational <span className="gradient-text">insights</span>
          </h2>
        </Reveal>
        <Reveal delay={0.08}>
          <p className="mb-9 mt-3 max-w-[580px] text-[17px] text-navy-muted">
            Structured transcripts, exception counts and resolution outcomes synced to your fleet
            systems. All figures below are illustrative sample data.
          </p>
        </Reveal>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Reveal>
            <TiltCard className="h-full">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-[0.13em] text-navy-muted">
                  Weekly calls handled
                </span>
                <Badge>Illustrative</Badge>
              </div>
              <ErrorBoundary fallback={<ChartSkeleton />}>
                <Suspense fallback={<ChartSkeleton />}>
                  <LazyWeeklyCallsChart animate={!reducedMotion && isInView} />
                </Suspense>
              </ErrorBoundary>
            </TiltCard>
          </Reveal>

          <Reveal delay={0.1}>
            <TiltCard className="flex h-full flex-wrap items-center gap-6">
              <ErrorBoundary
                fallback={<div className="h-[164px] w-[164px] rounded-full bg-frost" />}
              >
                <Suspense fallback={<div className="h-[164px] w-[164px] rounded-full bg-frost" />}>
                  <LazyResolutionDonutChart animate={!reducedMotion && isInView} />
                </Suspense>
              </ErrorBoundary>

              <div>
                <Badge className="mb-2">Illustrative</Badge>
                <div className="font-sans text-[clamp(42px,5.8vw,68px)] font-extrabold leading-none tracking-[-0.05em] text-navy">
                  {resolvedPercent}%
                </div>
                <p className="mt-2 text-[15px] text-navy-muted">
                  resolved without dispatcher escalation
                </p>
              </div>
            </TiltCard>
          </Reveal>

          <Reveal>
            <TiltCard className="h-full">
              <Badge className="mb-2">Illustrative</Badge>
              <div className="font-sans text-[clamp(42px,5.8vw,68px)] font-extrabold leading-none tracking-[-0.05em] text-navy">
                {languageCount}{' '}
                <span className="text-[0.38em] font-bold tracking-tight">languages</span>
              </div>
              <p className="mt-2 text-[15px] text-navy-muted">
                Drivers, warehouse teams and customers converse in English, Tamil, Hindi or Kannada.
              </p>
            </TiltCard>
          </Reveal>

          <Reveal delay={0.1}>
            <TiltCard className="h-full">
              <div id="integrations" className="scroll-mt-28">
                <div
                  aria-hidden="true"
                  className="grid h-[160px] place-items-center [perspective:900px]"
                >
                  <div
                    className={cn(
                      'cube-3d relative h-[88px] w-[88px]',
                      !reducedMotion && 'animate-cube-spin',
                    )}
                  >
                    {STACK_INTEGRATIONS.map((face) => (
                      <span
                        key={face.label}
                        style={{ transform: face.transform }}
                        className="absolute inset-0 grid place-items-center border-[1.5px] border-navy bg-powder/50 text-xs font-extrabold tracking-[0.06em] text-navy"
                      >
                        {face.label}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="mt-2 flex flex-col items-center gap-3 text-center">
                  <p className="text-[15px] text-navy-muted">
                    Syncs call outcomes directly into your TMS, telematics, WMS and CRM systems.
                  </p>
                  <Link
                    to="/integrations"
                    className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
                  >
                    Explore Integrations
                  </Link>
                </div>
              </div>
            </TiltCard>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
