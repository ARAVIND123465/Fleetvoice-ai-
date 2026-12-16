import { ArrowLeft, ArrowRight, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface OnboardingFooterProps {
  onBack?: () => void;
  onSaveAndExit?: () => void;
  onSkip?: () => void;
  skipLabel?: string;
  continueLabel?: string;
  formId?: string;
  isSubmitting?: boolean;
  hideContinue?: boolean;
}

export function OnboardingFooter({
  onBack,
  onSaveAndExit,
  onSkip,
  skipLabel = 'Skip for now',
  continueLabel = 'Continue',
  formId,
  isSubmitting = false,
  hideContinue = false,
}: OnboardingFooterProps): JSX.Element {
  return (
    <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-navy/15 pt-5">
      <div className="flex flex-wrap items-center gap-2">
        {onBack ? (
          <Button type="button" variant="outline" onClick={onBack}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back
          </Button>
        ) : null}
        {onSaveAndExit ? (
          <Button type="button" variant="ghost" onClick={onSaveAndExit}>
            <Save className="h-4 w-4" aria-hidden="true" />
            Save and Exit
          </Button>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        {onSkip ? (
          <Button type="button" variant="outline" onClick={onSkip}>
            {skipLabel}
          </Button>
        ) : null}
        {!hideContinue ? (
          <Button
            type={formId ? 'submit' : 'button'}
            form={formId}
            variant="primary"
            disabled={isSubmitting}
          >
            <span>{continueLabel}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        ) : null}
      </div>
    </div>
  );
}
