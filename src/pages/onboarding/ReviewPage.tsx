import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { INTEGRATION_ITEMS } from '@/data/integrations';
import { useDocumentTitle } from '@/hooks';
import { OnboardingLayout } from '@/layouts/OnboardingLayout';
import { mockOnboardingService } from '@/services/mockOnboarding.service';
import { useAuthStore } from '@/stores/auth.store';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { OnboardingFooter } from '@/components/onboarding/OnboardingFooter';
import { ReviewSection } from '@/components/onboarding/ReviewSection';
import { WorkspaceCreationLoader } from '@/components/onboarding/WorkspaceCreationLoader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export default function ReviewPage(): JSX.Element {
  useDocumentTitle('Onboarding · Review & Launch');
  const navigate = useNavigate();

  const store = useOnboardingStore();
  const [creating, setCreating] = useState<boolean>(false);

  const selectedIntegrationNames = INTEGRATION_ITEMS.filter((item) =>
    store.selectedIntegrations.includes(item.id),
  ).map((item) => `${item.name} (${item.status})`);

  const handleLaunch = (): void => {
    setCreating(true);
  };

  const handleCreationComplete = (): void => {
    void mockOnboardingService.createWorkspace(store).then(() => {
      store.completeOnboarding();
      useAuthStore.getState().signInSimulated({
        workEmail: store.companyProfile.businessEmail || undefined,
      });
      navigate('/onboarding/success');
    });
  };

  if (creating) {
    return (
      <OnboardingLayout
        stepId="review"
        title="Provisioning simulated workspace"
        description="Running local workspace creation simulation."
      >
        <WorkspaceCreationLoader onComplete={handleCreationComplete} />
      </OnboardingLayout>
    );
  }

  return (
    <OnboardingLayout
      stepId="review"
      title="Review and launch workspace"
      description="Confirm your organization, fleet, Voice AI, team and integration preferences before simulated provisioning."
    >
      <div className="space-y-4">
        <ReviewSection title="Company & Workspace Details" editTo="/onboarding/company">
          <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-semibold text-navy-muted">Company</dt>
              <dd className="font-semibold text-navy">
                {store.companyProfile.companyName || 'Not set'}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-navy-muted">Workspace URL</dt>
              <dd className="font-semibold text-navy">
                app.fleetvoice.ai/{store.companyProfile.workspaceSlug || 'fleet-workspace'}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-navy-muted">Industry &amp; Size</dt>
              <dd className="text-navy">
                {store.companyProfile.industryType} · {store.companyProfile.companySize}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-navy-muted">Location &amp; Time Zone</dt>
              <dd className="text-navy">
                {store.companyProfile.city || '—'}, {store.companyProfile.state || '—'},{' '}
                {store.companyProfile.country} · {store.companyProfile.timeZone}
              </dd>
            </div>
          </dl>
        </ReviewSection>

        <ReviewSection title="Fleet Configuration" editTo="/onboarding/fleet">
          <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-semibold text-navy-muted">Fleet Scale</dt>
              <dd className="font-semibold text-navy">
                {store.fleetConfig.vehicleCount} vehicles · {store.fleetConfig.driverCount} drivers
                · {store.fleetConfig.monthlyShipments} shipments/mo
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-navy-muted">Ownership</dt>
              <dd className="text-navy">{store.fleetConfig.ownershipType}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs font-semibold text-navy-muted">Vehicle Categories</dt>
              <dd className="text-navy">
                {store.fleetConfig.vehicleCategories.join(', ') || 'None'}
              </dd>
            </div>
          </dl>
        </ReviewSection>

        <ReviewSection title="Voice AI, Languages & Approvals" editTo="/onboarding/voice-ai">
          <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-semibold text-navy-muted">Languages</dt>
              <dd className="font-semibold text-navy">
                {store.voicePreferences.languages.join(', ')} (Default:{' '}
                {store.voicePreferences.defaultLanguage})
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-navy-muted">Channels</dt>
              <dd className="text-navy">
                {store.voicePreferences.communicationChannels.join(', ')}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs font-semibold text-navy-muted">Use Cases</dt>
              <dd className="text-navy">{store.voicePreferences.useCases.join(', ')}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs font-semibold text-navy-muted">Approval &amp; Escalation</dt>
              <dd className="text-navy">
                {store.voicePreferences.escalationPreference} ·{' '}
                {store.voicePreferences.requireSensitiveApproval
                  ? 'Dispatcher approval required for vehicle swaps'
                  : 'Standard policy'}
              </dd>
            </div>
          </dl>
        </ReviewSection>

        <ReviewSection title="Team Invitations (Simulated)" editTo="/onboarding/team">
          {store.teamInvitations.length === 0 ? (
            <p className="text-sm text-navy-muted">
              No additional team invitations queued (Organization Owner only).
            </p>
          ) : (
            <ul className="space-y-1.5 text-sm text-navy">
              {store.teamInvitations.map((inv) => (
                <li key={inv.id}>
                  <strong>{inv.email}</strong> — {inv.role}
                </li>
              ))}
            </ul>
          )}
        </ReviewSection>

        <ReviewSection title="Integration Preferences" editTo="/onboarding/integrations">
          {selectedIntegrationNames.length === 0 ? (
            <p className="text-sm text-navy-muted">
              No connectors selected yet (can configure later).
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {selectedIntegrationNames.map((name) => (
                <Badge key={name}>{name}</Badge>
              ))}
            </div>
          )}
        </ReviewSection>
      </div>

      <OnboardingFooter
        onBack={() => navigate('/onboarding/integrations')}
        onSaveAndExit={() => navigate('/')}
        hideContinue
      />
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs text-navy-muted">
          Frontend simulation only — no backend organization is provisioned.
        </span>
        <Button type="button" variant="primary" onClick={handleLaunch}>
          Create Workspace
        </Button>
      </div>
    </OnboardingLayout>
  );
}
