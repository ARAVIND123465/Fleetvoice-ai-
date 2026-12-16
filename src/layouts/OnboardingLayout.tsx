import { useEffect, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ONBOARDING_STEPS } from '@/data/onboarding.mock';
import { useReducedMotion } from '@/hooks';
import { useOnboardingStore } from '@/stores/onboarding.store';
import type { OnboardingStepId } from '@/types/onboarding.types';
import { ProgressBar } from '@/components/onboarding/ProgressBar';
import { OnboardingSidebar } from '@/components/onboarding/OnboardingSidebar';
import { StepIndicator } from '@/components/onboarding/StepIndicator';
import { Badge } from '@/components/ui/badge';

interface OnboardingLayoutProps {
  stepId: OnboardingStepId;
  title: string;
  description: string;
  children: ReactNode;
}

export function OnboardingLayout({
  stepId,
  title,
  description,
  children,
}: OnboardingLayoutProps): JSX.Element {
  const reducedMotion = useReducedMotion();
  const navigate = useNavigate();
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const completedSteps = useOnboardingStore((s) => s.completedSteps);
  const canAccessStep = useOnboardingStore((s) => s.canAccessStep);
  const getEarliestIncompleteRoute = useOnboardingStore((s) => s.getEarliestIncompleteRoute);
  const setCurrentStep = useOnboardingStore((s) => s.setCurrentStep);
  const saveDraft = useOnboardingStore((s) => s.saveDraft);

  useEffect(() => {
    setCurrentStep(stepId);
  }, [stepId, setCurrentStep]);

  // Frontend-only UX route guard preventing accidental step skipping
  if (!canAccessStep(stepId)) {
    return <Navigate to={getEarliestIncompleteRoute()} replace />;
  }

  const totalMainSteps = ONBOARDING_STEPS.length;
  const completedCount = ONBOARDING_STEPS.filter((s) => completedSteps.includes(s.id)).length;
  const completionPercent =
    stepId === 'success' ? 100 : Math.round((completedCount / totalMainSteps) * 100);

  const handleSaveAndExit = (): void => {
    saveDraft();
    setSavedNotice('Draft saved locally. Returning to FleetVoice AI home…');
    window.setTimeout(() => {
      navigate('/');
    }, 350);
  };

  return (
    <div className="min-h-screen bg-frost text-navy">
      <a
        href="#onboarding-main"
        className="fixed -top-32 left-4 z-50 rounded-[10px] bg-navy px-4 py-3 text-sm font-semibold text-surface shadow-xl transition-[top] duration-150 focus:top-3"
      >
        Skip to onboarding step
      </a>

      {/* Compact mobile header */}
      <header className="border-b border-navy/15 bg-surface/90 px-4 py-3 backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-[1160px] items-center justify-between gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-base font-extrabold tracking-tight text-navy"
          >
            <span
              aria-hidden="true"
              className="grid h-7 w-7 place-items-center rounded-lg bg-navy text-xs font-extrabold text-frost"
            >
              F
            </span>
            <span>FleetVoice AI</span>
          </Link>
          <div className="flex items-center gap-2">
            <Badge>Simulated</Badge>
            <button
              type="button"
              onClick={handleSaveAndExit}
              className="text-xs font-semibold text-navy underline underline-offset-4"
            >
              Save &amp; Exit
            </button>
          </div>
        </div>
        <div className="mx-auto mt-3 max-w-[1160px] space-y-2.5">
          <ProgressBar percentage={completionPercent} />
          <StepIndicator
            steps={ONBOARDING_STEPS}
            currentStep={stepId}
            completedSteps={completedSteps}
            canAccessStep={canAccessStep}
            compact
          />
        </div>
      </header>

      <div className="mx-auto grid max-w-[1200px] grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[320px_minmax(0,1fr)] lg:py-10">
        <OnboardingSidebar
          currentStep={stepId}
          completedSteps={completedSteps}
          completionPercent={completionPercent}
          canAccessStep={canAccessStep}
        />

        <main id="onboarding-main" className="min-w-0">
          {savedNotice ? (
            <div
              role="status"
              className="mb-4 rounded-xl border border-success/30 bg-success-soft px-4 py-3 text-sm font-semibold text-navy"
            >
              {savedNotice}
            </div>
          ) : null}

          <motion.div
            key={stepId}
            initial={reducedMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}
            className="fv-card"
          >
            {stepId !== 'success' ? (
              <div className="mb-6 border-b border-navy/10 pb-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-[0.12em] text-coral-deep">
                    {ONBOARDING_STEPS.find((s) => s.id === stepId)?.number ?? '01'} · Onboarding
                  </span>
                  <Badge>Simulated Setup</Badge>
                </div>
                <h1 className="heading-grad mt-2 font-display text-3xl font-semibold tracking-tight md:text-4xl">
                  {title}
                </h1>
                <p className="mt-2 max-w-[640px] text-[15px] text-navy-muted">{description}</p>
              </div>
            ) : null}

            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
}
