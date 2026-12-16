import { CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import type {
  CompanyProfileData,
  FleetConfigurationData,
  VoicePreferencesData,
} from '@/types/onboarding.types';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/buttonVariants';
import { cn } from '@/lib/utils';

interface OnboardingSuccessProps {
  companyProfile: Partial<CompanyProfileData>;
  fleetConfig: FleetConfigurationData;
  voicePreferences: VoicePreferencesData;
  selectedIntegrationCount: number;
  invitationCount: number;
}

export function OnboardingSuccess({
  companyProfile,
  fleetConfig,
  voicePreferences,
  selectedIntegrationCount,
  invitationCount,
}: OnboardingSuccessProps): JSX.Element {
  return (
    <div className="fv-card mx-auto max-w-[820px]">
      <div className="flex flex-wrap items-center gap-3">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-success-soft text-success">
          <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
        </span>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge>Setup Completed (Simulated)</Badge>
            <span className="text-xs font-bold uppercase tracking-[0.08em] text-navy-muted">
              app.fleetvoice.ai/{companyProfile.workspaceSlug || 'fleet-workspace'}
            </span>
          </div>
          <h1 className="heading-grad mt-1 font-display text-3xl font-semibold tracking-tight md:text-4xl">
            Your fleet is ready for a <span className="gradient-text">smarter</span> journey.
          </h1>
        </div>
      </div>

      <p className="mt-4 text-base text-navy-muted">
        Simulated workspace setup is complete for{' '}
        <strong className="text-navy">
          {companyProfile.companyName || 'Your Logistics Company'}
        </strong>
        . Review your configuration below or open the temporary workspace preview.
      </p>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-navy/10 bg-frost p-4">
          <span className="text-xs font-bold uppercase tracking-[0.08em] text-navy-muted">
            Company &amp; Workspace
          </span>
          <p className="mt-1.5 font-display text-lg font-semibold text-navy">
            {companyProfile.workspaceName || companyProfile.companyName || 'Fleet Workspace'}
          </p>
          <p className="mt-1 text-xs text-navy-muted">
            {companyProfile.industryType || 'Fleet operator'} · {companyProfile.city || 'City'},{' '}
            {companyProfile.country || 'India'}
          </p>
        </div>

        <div className="rounded-2xl border border-navy/10 bg-frost p-4">
          <span className="text-xs font-bold uppercase tracking-[0.08em] text-navy-muted">
            Fleet Configuration
          </span>
          <p className="mt-1.5 font-display text-lg font-semibold text-navy">
            {fleetConfig.vehicleCount} vehicles · {fleetConfig.driverCount} drivers
          </p>
          <p className="mt-1 text-xs text-navy-muted">
            {fleetConfig.ownershipType} · {fleetConfig.vehicleCategories.slice(0, 2).join(', ')}
          </p>
        </div>

        <div className="rounded-2xl border border-navy/10 bg-frost p-4">
          <span className="text-xs font-bold uppercase tracking-[0.08em] text-navy-muted">
            Voice AI Preferences
          </span>
          <p className="mt-1.5 font-display text-lg font-semibold text-navy">
            Default: {voicePreferences.defaultLanguage}
          </p>
          <p className="mt-1 text-xs text-navy-muted">
            Languages: {voicePreferences.languages.join(', ')} · {voicePreferences.useCases.length}{' '}
            use cases
          </p>
        </div>

        <div className="rounded-2xl border border-navy/10 bg-frost p-4">
          <span className="text-xs font-bold uppercase tracking-[0.08em] text-navy-muted">
            Team &amp; Integrations
          </span>
          <p className="mt-1.5 font-display text-lg font-semibold text-navy">
            {invitationCount} simulated invites · {selectedIntegrationCount} integrations
          </p>
          <p className="mt-1 text-xs text-navy-muted">
            Status: Simulated onboarding complete (preview mode)
          </p>
        </div>
      </div>

      <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-navy/10 pt-6">
        <Link to="/app/dashboard" className="btn-primary">
          Go to Workspace
        </Link>
        <Link to="/demo" className={cn(buttonVariants({ variant: 'outline' }))}>
          Explore Product Demo
        </Link>
        <Link to="/onboarding/review" className={cn(buttonVariants({ variant: 'ghost' }))}>
          View Setup Summary
        </Link>
      </div>
    </div>
  );
}
