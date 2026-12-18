import { ArrowUpRight, CreditCard } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { OrganizationSubscription, SubscriptionPlan } from '@/types/subscription.types';
import { SubscriptionStatusBadge } from './SubscriptionStatusBadge';

export function CurrentSubscriptionCard({
  subscription,
  plan,
  billingContactEmail,
}: {
  subscription: OrganizationSubscription;
  plan: SubscriptionPlan;
  billingContactEmail: string;
}): JSX.Element {
  return (
    <section
      aria-label="Current organization subscription summary"
      className="dark-surface rounded-card border border-navy bg-navy p-6 text-frost shadow-lg"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-frost/15 pb-4">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-coral">
            <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
            {subscription.id} · Simulated Workspace Subscription
          </span>
          <h2 className="font-display text-2xl font-semibold text-frost">
            {plan.displayBadge} — <span className="text-coral">{plan.pricingDisplayLabel}</span>
          </h2>
          <p className="max-w-2xl text-xs text-powder">{plan.tagline}</p>
        </div>

        <SubscriptionStatusBadge status={subscription.status} />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-4 text-xs sm:grid-cols-4">
        <div>
          <span className="text-[11px] text-powder">Organization</span>
          <strong className="mt-0.5 block text-frost">{subscription.organizationName}</strong>
        </div>
        <div>
          <span className="text-[11px] text-powder">Billing Cycle &amp; Period</span>
          <strong className="mt-0.5 block text-frost">
            {subscription.billingCycle} · {subscription.currentPeriod.label}
          </strong>
        </div>
        <div>
          <span className="text-[11px] text-powder">Next Renewal Preview</span>
          <strong className="mt-0.5 block font-mono text-frost">
            {subscription.renewalDateIso}
          </strong>
        </div>
        <div>
          <span className="text-[11px] text-powder">Billing Contact (Placeholder)</span>
          <strong className="mt-0.5 block truncate text-frost">{billingContactEmail}</strong>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-frost/15 pt-4 text-xs">
        <span className="text-powder">
          Start Date: <strong className="text-frost">{subscription.startDateIso}</strong> · Updated:{' '}
          {subscription.lastUpdatedLabel}
        </span>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/app/billing/plans"
            className="inline-flex items-center gap-1 rounded-xl bg-coral px-3.5 py-2 font-bold text-navy hover:opacity-95"
          >
            Compare Plans
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <Link
            to="/app/billing/subscription"
            className="inline-flex items-center gap-1 rounded-xl border border-frost/20 bg-surface/10 px-3.5 py-2 font-semibold text-frost hover:bg-surface/20"
          >
            Manage Lifecycle
          </Link>
        </div>
      </div>
    </section>
  );
}
