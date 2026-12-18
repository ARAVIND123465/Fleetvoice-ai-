import { useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, LockKeyhole, ShieldCheck } from 'lucide-react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ORG_ROLES } from '@/config/permissions';
import { useDocumentTitle } from '@/hooks';
import { useAuthStore } from '@/stores/auth.store';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { useTeamStore } from '@/stores/team.store';
import type { OrganizationRole } from '@/types/workspace.types';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { buttonVariants } from '@/components/ui/buttonVariants';
import { cn } from '@/lib/utils';

interface LoginLocationState {
  from?: string;
}

export default function LoginPage(): JSX.Element {
  useDocumentTitle('Sign In (Simulated)');
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const inviteId = searchParams.get('invite');
  const state = (location.state as LoginLocationState | null) ?? null;

  const invitations = useTeamStore((s) => s.invitations);
  const acceptSimulatedInvitation = useTeamStore((s) => s.acceptSimulatedInvitation);
  const invitedRecord = inviteId ? invitations.find((i) => i.id === inviteId) : undefined;

  const signInSimulated = useAuthStore((s) => s.signInSimulated);
  const currentUser = useAuthStore((s) => s.user);
  const isCompleted = useOnboardingStore((s) => s.isCompleted);
  const getEarliestIncompleteRoute = useOnboardingStore((s) => s.getEarliestIncompleteRoute);
  const completeOnboarding = useOnboardingStore((s) => s.completeOnboarding);
  const setCompanyProfile = useOnboardingStore((s) => s.setCompanyProfile);

  const [workEmail, setWorkEmail] = useState(currentUser.workEmail);
  const [fullName, setFullName] = useState(currentUser.fullName);
  const [role, setRole] = useState<OrganizationRole>(currentUser.role);

  const resolveDestination = (completed: boolean): string => {
    if (!completed) {
      return getEarliestIncompleteRoute();
    }
    if (state?.from && state.from.startsWith('/app')) {
      return state.from;
    }
    return '/app/dashboard';
  };

  const handleSimulatedLogin = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    signInSimulated({
      fullName: fullName.trim() || 'Operations Lead',
      workEmail: workEmail.trim() || 'ops@fleetvoice-demo.example',
      role,
    });
    navigate(resolveDestination(isCompleted), { replace: true });
  };

  const handleDemoWorkspaceLogin = (): void => {
    signInSimulated({
      fullName: fullName.trim() || 'Aravindhan R.',
      workEmail: workEmail.trim() || 'aravindhan@fleetvoice-demo.example',
      role,
    });
    if (!isCompleted) {
      setCompanyProfile(
        {
          companyName: 'Apex Corridor Logistics',
          workspaceName: 'South Corridor Operations',
          workspaceSlug: 'apex-corridor-logistics',
          industryType: 'Fleet operator',
          businessEmail: workEmail.trim() || 'aravindhan@fleetvoice-demo.example',
          businessPhone: '+91 80 4120 9800',
          country: 'India',
          state: 'Karnataka',
          city: 'Bengaluru',
          timeZone: 'Asia/Kolkata (IST, UTC+05:30)',
          companySize: '51–200 employees',
        },
        true,
      );
      completeOnboarding();
    }
    navigate(resolveDestination(true), { replace: true });
  };

  return (
    <section className="section-pad">
      <div className="container-page">
        <div className="mx-auto grid max-w-[980px] grid-cols-1 gap-8 lg:grid-cols-[1.05fr_1fr] lg:items-start">
          <div>
            <StatusBadge tone="coral">Simulated Frontend Access</StatusBadge>
            <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight text-navy sm:text-4xl">
              Sign in to <span className="gradient-text font-normal italic">FleetVoice AI</span>
            </h1>
            <p className="mt-3 text-base leading-relaxed text-navy-muted">
              Enter your simulated workspace session to preview the internal operations shell,
              role-based navigation, workspace switching, and notification center.
            </p>

            <div className="fv-card mt-6 space-y-3 bg-surface">
              <div className="flex items-start gap-3">
                <ShieldCheck
                  className="mt-0.5 h-5 w-5 shrink-0 text-coral-deep"
                  aria-hidden="true"
                />
                <div>
                  <h2 className="text-sm font-bold text-navy">Frontend Simulation Notice</h2>
                  <p className="mt-1 text-xs leading-relaxed text-navy-muted">
                    No passwords, tokens, or real authentication backends are connected. Route
                    guards and role previews demonstrate enterprise UX flow before backend
                    integration.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 border-t border-navy/10 pt-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-navy" aria-hidden="true" />
                <div>
                  <h3 className="text-sm font-bold text-navy">Onboarding &amp; Session Flow</h3>
                  <p className="mt-1 text-xs leading-relaxed text-navy-muted">
                    Users with incomplete onboarding resume where they left off. Completed
                    workspaces open directly into the internal application shell.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="fv-card p-6 sm:p-7">
            {invitedRecord ? (
              <div
                role="status"
                className="mb-4 rounded-xl border border-powder-deep/45 bg-powder-soft/35 p-3 text-xs text-navy"
              >
                <strong className="block">
                  Simulated Invitation Preview · {invitedRecord.inviteeName}
                </strong>
                <span className="text-navy-muted">
                  Role: {invitedRecord.roleName} · Email: {invitedRecord.demoWorkEmail} · Status:{' '}
                  {invitedRecord.status}
                </span>
                {invitedRecord.status === 'Pending' ? (
                  <button
                    type="button"
                    onClick={() => {
                      const res = acceptSimulatedInvitation(invitedRecord.id);
                      if (res.ok && res.member) {
                        signInSimulated({
                          fullName: res.member.fullName,
                          workEmail: res.member.demoEmail,
                          role: res.member.mappedSessionRole,
                        });
                        if (!isCompleted) completeOnboarding();
                        navigate('/app/dashboard', { replace: true });
                      }
                    }}
                    className="btn-primary mt-2 text-xs"
                  >
                    Accept Simulated Invite &amp; Enter Workspace
                  </button>
                ) : null}
              </div>
            ) : null}
            <div className="flex items-center gap-2 border-b border-navy/10 pb-4">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-navy text-frost">
                <LockKeyhole className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-lg font-semibold text-navy">Workspace Session</h2>
                <p className="text-xs text-navy-muted">
                  Onboarding status: {isCompleted ? 'Completed' : 'Pending setup'}
                </p>
              </div>
            </div>

            <form onSubmit={handleSimulatedLogin} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="login-full-name"
                  className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
                >
                  Display Name
                </label>
                <input
                  id="login-full-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1.5 min-h-[42px] w-full rounded-[10px] border border-navy/15 bg-frost/60 px-3 text-sm text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral"
                  placeholder="Aravindhan R."
                />
              </div>

              <div>
                <label
                  htmlFor="login-work-email"
                  className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
                >
                  Work Email
                </label>
                <input
                  id="login-work-email"
                  type="email"
                  required
                  value={workEmail}
                  onChange={(e) => setWorkEmail(e.target.value)}
                  className="mt-1.5 min-h-[42px] w-full rounded-[10px] border border-navy/15 bg-frost/60 px-3 text-sm text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral"
                  placeholder="ops@company.example"
                />
              </div>

              <div>
                <label
                  htmlFor="login-role"
                  className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
                >
                  Simulated Organization Role
                </label>
                <select
                  id="login-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value as OrganizationRole)}
                  className="mt-1.5 min-h-[42px] w-full rounded-[10px] border border-navy/15 bg-frost/60 px-3 text-sm text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral"
                >
                  {ORG_ROLES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2.5 pt-2">
                <button type="submit" className="btn-primary w-full justify-center">
                  {isCompleted ? 'Sign In to Workspace (Simulated)' : 'Sign In & Continue Setup'}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={handleDemoWorkspaceLogin}
                  className={cn(
                    buttonVariants({ variant: 'outline' }),
                    'w-full justify-center bg-surface',
                  )}
                >
                  Enter Completed Demo Workspace
                </button>
              </div>
            </form>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-navy/10 pt-4 text-xs text-navy-muted">
              <Link to="/onboarding/company" className="font-semibold text-navy hover:underline">
                Start New Company Onboarding
              </Link>
              <Link to="/" className="hover:underline">
                Back to Public Site
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
