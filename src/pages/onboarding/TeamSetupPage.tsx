import { zodResolver } from '@hookform/resolvers/zod';
import { UserPlus } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { useDocumentTitle } from '@/hooks';
import { OnboardingLayout } from '@/layouts/OnboardingLayout';
import { teamInvitationSchema } from '@/schemas/onboarding.schema';
import { useOnboardingStore } from '@/stores/onboarding.store';
import type { TeamRole } from '@/types/onboarding.types';
import { OnboardingFooter } from '@/components/onboarding/OnboardingFooter';
import { RoleSelector } from '@/components/onboarding/RoleSelector';
import { TeamInvitationRow } from '@/components/onboarding/TeamInvitationRow';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

type InvitationFormValues = z.infer<typeof teamInvitationSchema>;

export default function TeamSetupPage(): JSX.Element {
  useDocumentTitle('Onboarding · Team Setup');
  const navigate = useNavigate();

  const companyProfile = useOnboardingStore((s) => s.companyProfile);
  const teamInvitations = useOnboardingStore((s) => s.teamInvitations);
  const addTeamInvitation = useOnboardingStore((s) => s.addTeamInvitation);
  const removeTeamInvitation = useOnboardingStore((s) => s.removeTeamInvitation);
  const markTeamStepComplete = useOnboardingStore((s) => s.markTeamStepComplete);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    setError,
    reset,
    formState: { errors },
  } = useForm<InvitationFormValues>({
    resolver: zodResolver(teamInvitationSchema),
    defaultValues: {
      email: '',
      fullName: '',
      role: 'Dispatcher',
    },
  });

  const selectedRole = watch('role');

  const onAddInvite = (values: InvitationFormValues): void => {
    const normalized = values.email.trim().toLowerCase();
    const duplicate = teamInvitations.some(
      (item) => item.email.trim().toLowerCase() === normalized,
    );
    if (duplicate) {
      setError('email', {
        type: 'manual',
        message: `${values.email} has already been added to the simulated invitation list.`,
      });
      return;
    }

    addTeamInvitation({
      email: normalized,
      fullName: values.fullName.trim(),
      role: values.role,
    });
    reset({ email: '', fullName: '', role: values.role });
  };

  const handleProceed = (): void => {
    markTeamStepComplete();
    navigate('/onboarding/integrations');
  };

  return (
    <OnboardingLayout
      stepId="team"
      title="Prepare team invitations"
      description="Add dispatchers, fleet managers and analysts to your workspace. Invitations are simulated locally and no emails are sent."
    >
      <div className="space-y-6">
        {/* Organization Owner indicator */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-navy/15 bg-powder-soft/45 p-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.08em] text-navy-muted">
              Current Session Role
            </span>
            <p className="mt-0.5 text-sm font-semibold text-navy">
              Organization Owner · {companyProfile.businessEmail || 'owner@fleet-workspace'}
            </p>
          </div>
          <Badge>Organization Owner</Badge>
        </div>

        {/* Add Invitation Form */}
        <form
          onSubmit={(e) => void handleSubmit(onAddInvite)(e)}
          noValidate
          className="rounded-2xl border border-navy/15 bg-frost p-5"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="invite-email" className="block text-sm font-semibold text-navy">
                Team member email
              </label>
              <input
                id="invite-email"
                type="email"
                {...register('email')}
                placeholder="dispatcher@company.com"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-navy/20 bg-surface px-3.5 py-2 text-sm text-navy"
              />
              {errors.email ? (
                <p role="alert" className="mt-1 text-xs font-semibold text-coral-deep">
                  {errors.email.message}
                </p>
              ) : null}
            </div>

            <div>
              <label htmlFor="invite-name" className="block text-sm font-semibold text-navy">
                Full name (optional)
              </label>
              <input
                id="invite-name"
                type="text"
                {...register('fullName')}
                placeholder="Karthik Rajan"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-navy/20 bg-surface px-3.5 py-2 text-sm text-navy"
              />
            </div>
          </div>

          <div className="mt-4">
            <RoleSelector
              id="invite-role"
              value={selectedRole}
              onChange={(role: TeamRole) => setValue('role', role)}
            />
          </div>

          <div className="mt-4 flex justify-end">
            <Button type="submit" variant="outline">
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              Add Invitation
            </Button>
          </div>
        </form>

        {/* Invitations List / Empty State */}
        <div>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-navy">
              Prepared invitations ({teamInvitations.length})
            </h2>
            <Badge>Simulated · No emails sent</Badge>
          </div>

          {teamInvitations.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-navy/20 bg-frost/60 p-6 text-center text-sm text-navy-muted">
              No team invitations added yet. Add colleagues above or click{' '}
              <strong>Skip for now</strong> to continue as Organization Owner.
            </div>
          ) : (
            <ul className="space-y-2.5">
              {teamInvitations.map((inv) => (
                <TeamInvitationRow key={inv.id} invitation={inv} onRemove={removeTeamInvitation} />
              ))}
            </ul>
          )}
        </div>
      </div>

      <OnboardingFooter
        onBack={() => navigate('/onboarding/voice-ai')}
        onSkip={handleProceed}
        skipLabel="Skip for now"
        continueLabel="Continue"
        onSaveAndExit={() => navigate('/')}
        hideContinue
      />
      <div className="mt-3 flex justify-end">
        <Button type="button" variant="primary" onClick={handleProceed}>
          Continue
        </Button>
      </div>
    </OnboardingLayout>
  );
}
