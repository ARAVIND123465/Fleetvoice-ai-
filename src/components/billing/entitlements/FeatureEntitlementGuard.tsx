import type { ReactNode } from 'react';
import { Lock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePlanEntitlements } from '@/hooks/usePlanEntitlements';
import type { FeatureEntitlementKey } from '@/services/entitlement.service';

export function FeatureEntitlementGuard({
  feature,
  children,
}: {
  feature: FeatureEntitlementKey;
  children: ReactNode;
}): JSX.Element {
  const { currentPlan, canFeature } = usePlanEntitlements();
  const check = canFeature(feature);

  if (check.allowed) {
    return <>{children}</>;
  }

  return (
    <div className="fv-card flex flex-wrap items-center justify-between gap-4 border-coral-deep/30 bg-coral-soft/20 p-5 text-xs">
      <div className="flex items-start gap-2.5">
        <Lock className="mt-0.5 h-4 w-4 shrink-0 text-coral-deep" aria-hidden="true" />
        <div>
          <strong className="block font-display text-sm font-semibold text-navy">
            Preview Feature Requires {check.requiredTierHint} Plan
          </strong>
          <p className="mt-0.5 text-navy-muted">
            Current demonstration plan ({currentPlan.displayBadge}) displays this capability as an
            upgrade preview. Critical operational workflows remain accessible.
          </p>
        </div>
      </div>
      <Link to="/app/billing/plans" className="btn-primary text-xs">
        Compare Plans
      </Link>
    </div>
  );
}
