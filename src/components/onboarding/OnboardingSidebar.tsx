import { Link } from 'react-router-dom';
import { ONBOARDING_STEPS } from '@/data/onboarding.mock';
import type { OnboardingStepId } from '@/types/onboarding.types';
import { Badge } from '@/components/ui/badge';
import { ProgressBar } from './ProgressBar';
import { StepIndicator } from './StepIndicator';

interface OnboardingSidebarProps {
  currentStep: OnboardingStepId;
  completedSteps: ReadonlyArray<OnboardingStepId>;
  completionPercent: number;
  canAccessStep: (step: OnboardingStepId) => boolean;
}

export function OnboardingSidebar({
  currentStep,
  completedSteps,
  completionPercent,
  canAccessStep,
}: OnboardingSidebarProps): JSX.Element {
  return (
    <aside className="hidden lg:flex lg:flex-col lg:justify-between lg:rounded-card lg:border lg:border-navy/15 lg:bg-surface/90 lg:p-6 lg:shadow-[0_12px_32px_rgba(11,20,38,0.06)]">
      <div>
        <Link
          to="/"
          className="inline-flex items-center gap-2.5 text-[17px] font-extrabold tracking-tight text-navy"
        >
          <span
            aria-hidden="true"
            className="grid h-8 w-8 place-items-center rounded-[9px] bg-navy text-sm font-extrabold text-frost"
          >
            F
          </span>
          <span>FleetVoice AI</span>
        </Link>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-navy-muted">
            Workspace Setup
          </span>
          <Badge>Simulated</Badge>
        </div>

        <div className="mt-5">
          <ProgressBar percentage={completionPercent} />
        </div>

        <div className="mt-6">
          <StepIndicator
            steps={ONBOARDING_STEPS}
            currentStep={currentStep}
            completedSteps={completedSteps}
            canAccessStep={canAccessStep}
          />
        </div>
      </div>

      <div className="mt-6 rounded-xl border border-navy/10 bg-frost p-3.5 text-xs text-navy-muted">
        Non-sensitive workspace preferences are saved locally in your browser draft. No live
        telephony or database accounts are created.
      </div>
    </aside>
  );
}
