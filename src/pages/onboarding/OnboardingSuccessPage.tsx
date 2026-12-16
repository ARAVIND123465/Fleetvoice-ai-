import { useDocumentTitle } from '@/hooks';
import { OnboardingLayout } from '@/layouts/OnboardingLayout';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { OnboardingSuccess } from '@/components/onboarding/OnboardingSuccess';

export default function OnboardingSuccessPage(): JSX.Element {
  useDocumentTitle('Workspace Ready');

  const companyProfile = useOnboardingStore((s) => s.companyProfile);
  const fleetConfig = useOnboardingStore((s) => s.fleetConfig);
  const voicePreferences = useOnboardingStore((s) => s.voicePreferences);
  const selectedIntegrations = useOnboardingStore((s) => s.selectedIntegrations);
  const teamInvitations = useOnboardingStore((s) => s.teamInvitations);

  return (
    <OnboardingLayout
      stepId="success"
      title="Workspace ready"
      description="Your simulated FleetVoice AI workspace is configured."
    >
      <OnboardingSuccess
        companyProfile={companyProfile}
        fleetConfig={fleetConfig}
        voicePreferences={voicePreferences}
        selectedIntegrationCount={selectedIntegrations.length}
        invitationCount={teamInvitations.length}
      />
    </OnboardingLayout>
  );
}
