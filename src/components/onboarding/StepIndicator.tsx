import { Check } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { OnboardingStepId, StepDefinition } from '@/types/onboarding.types';
import { cn } from '@/lib/utils';

interface StepIndicatorProps {
  steps: ReadonlyArray<StepDefinition>;
  currentStep: OnboardingStepId;
  completedSteps: ReadonlyArray<OnboardingStepId>;
  canAccessStep: (step: OnboardingStepId) => boolean;
  compact?: boolean;
}

export function StepIndicator({
  steps,
  currentStep,
  completedSteps,
  canAccessStep,
  compact = false,
}: StepIndicatorProps): JSX.Element {
  if (compact) {
    return (
      <nav aria-label="Onboarding steps" className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {steps.map((step) => {
          const isCurrent = step.id === currentStep;
          const isDone = completedSteps.includes(step.id);
          const accessible = canAccessStep(step.id);

          const pill = (
            <span
              className={cn(
                'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors',
                isCurrent && 'border-navy bg-navy text-frost',
                !isCurrent && isDone && 'border-success/30 bg-success-soft text-navy',
                !isCurrent && !isDone && 'border-navy/15 bg-surface text-navy-muted',
              )}
            >
              {isDone && !isCurrent ? (
                <Check className="h-3.5 w-3.5 text-success" aria-hidden="true" />
              ) : (
                <span>{step.number}</span>
              )}
              <span>{step.title}</span>
            </span>
          );

          return accessible ? (
            <Link key={step.id} to={step.route} aria-current={isCurrent ? 'step' : undefined}>
              {pill}
            </Link>
          ) : (
            <span key={step.id} aria-disabled="true" className="opacity-65">
              {pill}
            </span>
          );
        })}
      </nav>
    );
  }

  return (
    <nav aria-label="Onboarding steps" className="space-y-2">
      {steps.map((step) => {
        const isCurrent = step.id === currentStep;
        const isDone = completedSteps.includes(step.id);
        const accessible = canAccessStep(step.id);

        const content = (
          <div
            className={cn(
              'flex items-start gap-3 rounded-2xl border p-3 transition-all',
              isCurrent && 'border-navy bg-navy text-frost shadow-md',
              !isCurrent && isDone && 'border-navy/15 bg-surface text-navy hover:bg-frost',
              !isCurrent && !isDone && 'border-transparent bg-transparent text-navy-muted',
              accessible && !isCurrent && 'hover:border-navy/15 hover:bg-surface/80',
            )}
          >
            <span
              className={cn(
                'mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border text-xs font-bold',
                isCurrent && 'border-coral bg-coral text-navy',
                !isCurrent && isDone && 'border-success bg-success text-surface',
                !isCurrent && !isDone && 'border-navy/20 bg-surface text-navy-muted',
              )}
            >
              {isDone && !isCurrent ? (
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                step.number
              )}
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span
                  className={cn('text-sm font-semibold', isCurrent ? 'text-frost' : 'text-navy')}
                >
                  {step.title}
                </span>
                {!step.required ? (
                  <span
                    className={cn(
                      'text-[10px] font-bold uppercase tracking-wider',
                      isCurrent ? 'text-powder' : 'text-navy-muted',
                    )}
                  >
                    Optional
                  </span>
                ) : null}
              </div>
              <p
                className={cn(
                  'mt-0.5 text-xs leading-snug',
                  isCurrent ? 'text-powder-soft' : 'text-navy-muted',
                )}
              >
                {step.description}
              </p>
            </div>
          </div>
        );

        return accessible ? (
          <Link
            key={step.id}
            to={step.route}
            aria-current={isCurrent ? 'step' : undefined}
            className="block"
          >
            {content}
          </Link>
        ) : (
          <div key={step.id} aria-disabled="true" className="cursor-not-allowed opacity-60">
            {content}
          </div>
        );
      })}
    </nav>
  );
}
