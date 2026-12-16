import { ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth.store';
import { buttonVariants } from '@/components/ui/buttonVariants';
import { cn } from '@/lib/utils';
import { StatusBadge } from './StatusBadge';

interface PermissionDeniedProps {
  moduleName: string;
}

export function PermissionDenied({ moduleName }: PermissionDeniedProps): JSX.Element {
  const role = useAuthStore((s) => s.user.role);

  return (
    <div
      role="alert"
      className="mx-auto max-w-[640px] rounded-card border border-coral-deep/25 bg-surface p-8 text-center shadow-sm"
    >
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-coral-soft text-coral-ink">
        <ShieldAlert className="h-6 w-6" aria-hidden="true" />
      </span>
      <div className="mt-3">
        <StatusBadge tone="coral">Restricted Preview</StatusBadge>
      </div>
      <h1 className="mt-3 font-display text-2xl font-semibold text-navy">
        Access restricted for {moduleName}
      </h1>
      <p className="mt-2 text-sm text-navy-muted">
        Your current simulated role (<strong className="text-navy">{role}</strong>) does not include
        navigation access to this module. Switch roles in the profile menu to preview restricted
        routes.
      </p>
      <p className="mt-2 text-xs text-navy-muted">
        Note: Frontend role checks are presentation controls only; real authorization will be
        enforced by the backend.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link to="/app/dashboard" className="btn-primary">
          Return to Control Tower
        </Link>
        <Link to="/app/profile" className={cn(buttonVariants({ variant: 'outline' }))}>
          Switch Simulated Role
        </Link>
      </div>
    </div>
  );
}
