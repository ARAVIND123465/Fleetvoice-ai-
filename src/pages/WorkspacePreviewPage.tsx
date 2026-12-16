import { Link, useNavigate } from 'react-router-dom';
import { RotateCcw } from 'lucide-react';
import { useDocumentTitle } from '@/hooks';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { PageHero } from '@/components/common/PageHero';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { buttonVariants } from '@/components/ui/buttonVariants';
import { cn } from '@/lib/utils';

export default function WorkspacePreviewPage(): JSX.Element {
  useDocumentTitle('Temporary Workspace Preview');
  const navigate = useNavigate();

  const companyProfile = useOnboardingStore((s) => s.companyProfile);
  const fleetConfig = useOnboardingStore((s) => s.fleetConfig);
  const voicePreferences = useOnboardingStore((s) => s.voicePreferences);
  const selectedIntegrations = useOnboardingStore((s) => s.selectedIntegrations);
  const isCompleted = useOnboardingStore((s) => s.isCompleted);
  const resetOnboarding = useOnboardingStore((s) => s.resetOnboarding);

  const handleReset = (): void => {
    resetOnboarding();
    navigate('/onboarding/company');
  };

  return (
    <>
      <PageHero
        eyebrow="Temporary Workspace Preview"
        badge="Simulated · Task 07 Dashboard Pending"
        titlePrefix={companyProfile.workspaceName || 'FleetVoice'}
        titleHighlight="Workspace"
        description="This temporary workspace preview summarizes your onboarding configuration until the full internal operations dashboard is implemented."
        primaryAction={{ label: 'Explore Live Demo', to: '/demo' }}
        secondaryAction={{ label: 'View Setup Summary', to: '/onboarding/review' }}
      />

      <section className="relative z-10 pb-20">
        <div className="mx-auto max-w-[1100px] px-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="fv-card">
              <Badge>Organization</Badge>
              <h2 className="mt-3 font-display text-xl font-semibold text-navy">
                {companyProfile.companyName || 'Demo Logistics Organization'}
              </h2>
              <p className="mt-1 text-sm text-navy-muted">
                URL: app.fleetvoice.ai/{companyProfile.workspaceSlug || 'fleet-workspace'}
              </p>
              <p className="mt-2 text-xs text-navy-muted">
                Status: {isCompleted ? 'Onboarding completed (Simulated)' : 'Draft in progress'}
              </p>
            </div>

            <div className="fv-card">
              <Badge>Fleet Profile</Badge>
              <h2 className="mt-3 font-display text-xl font-semibold text-navy">
                {fleetConfig.vehicleCount} vehicles · {fleetConfig.driverCount} drivers
              </h2>
              <p className="mt-1 text-sm text-navy-muted">{fleetConfig.ownershipType}</p>
              <p className="mt-2 text-xs text-navy-muted">
                Categories: {fleetConfig.vehicleCategories.join(', ')}
              </p>
            </div>

            <div className="fv-card">
              <Badge>Voice AI &amp; Connectors</Badge>
              <h2 className="mt-3 font-display text-xl font-semibold text-navy">
                Default: {voicePreferences.defaultLanguage}
              </h2>
              <p className="mt-1 text-sm text-navy-muted">
                {voicePreferences.languages.join(', ')}
              </p>
              <p className="mt-2 text-xs text-navy-muted">
                {selectedIntegrations.length} integration preferences queued
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-navy/15 bg-surface p-5">
            <p className="text-sm text-navy-muted">
              Want to re-run the onboarding wizard or test validation from step 01?
            </p>
            <div className="flex flex-wrap gap-2.5">
              <Button type="button" variant="outline" onClick={handleReset}>
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Reset Onboarding
              </Button>
              <Link to="/onboarding/company" className={cn(buttonVariants({ variant: 'primary' }))}>
                Resume / Edit Setup
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
