import { Suspense, lazy, useMemo } from 'react';
import { Bell, Calculator, CreditCard, FileText, Gauge, Settings } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePlanEntitlements, useSubscription, useUsageMetrics } from '@/hooks';
import { formatMinorCurrency } from '@/services/billingCalculation.service';
import { useBillingStore } from '@/stores/billing.store';
import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton';
import { PageHeader } from '@/components/shared/PageHeader';
import { BillingNotificationPanel } from '../alerts/BillingNotificationPanel';
import { CurrentSubscriptionCard } from '../subscription/CurrentSubscriptionCard';
import { UsageKPICard } from '../usage/UsageKPICard';

const BillingAnalyticsPanel = lazy(
  () => import('@/components/billing/analytics/BillingAnalyticsPanel'),
);

export function BillingDashboard(): JSX.Element {
  const { activeWorkspace, subscription, currentPlan } = useSubscription();
  const { profile, usageSummary, workspaceEvents } = useUsageMetrics();
  const { effectiveBillingRole } = usePlanEntitlements();

  const invoices = useBillingStore((s) => s.invoices);
  const activity = useBillingStore((s) => s.activity);

  const wsInvoices = useMemo(
    () => invoices.filter((i) => i.workspaceId === activeWorkspace.id),
    [invoices, activeWorkspace.id],
  );
  const wsActivity = useMemo(
    () => activity.filter((a) => a.workspaceId === activeWorkspace.id),
    [activity, activeWorkspace.id],
  );

  const outstandingInvoices = wsInvoices.filter(
    (i) => i.status === 'Open' || i.status === 'Past due',
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Role: ${effectiveBillingRole}`}
        title="Subscription, Billing & Usage Management"
        description="Monitor Custom tier entitlements, metered voice/token/automation consumption, demonstration invoices, budget alerts, and projected operational costs."
        badgeLabel="Simulation Mode · No Real Charges"
        badgeTone="coral"
        actions={
          <>
            <Link
              to="/app/billing/plans"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
              Compare Plans
            </Link>
            <Link
              to="/app/billing/usage"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <Gauge className="h-3.5 w-3.5" aria-hidden="true" />
              View Usage
            </Link>
            <Link
              to="/app/billing/invoices"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              View Invoices
            </Link>
            <Link
              to="/app/billing/estimator"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
              Cost Estimator
            </Link>
            <Link
              to="/app/billing/settings"
              className="btn-primary inline-flex min-h-[36px] items-center gap-1.5 text-xs"
            >
              <Settings className="h-3.5 w-3.5" aria-hidden="true" />
              Billing Settings
            </Link>
          </>
        }
      />

      <CurrentSubscriptionCard
        subscription={subscription}
        plan={currentPlan}
        billingContactEmail={profile.billingContactEmailPlaceholder}
      />

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <UsageKPICard
          metric={usageSummary.metrics.voice_call_minutes}
          currency={profile.currency}
        />
        <UsageKPICard
          metric={usageSummary.metrics.workflow_executions}
          currency={profile.currency}
        />
        <UsageKPICard metric={usageSummary.metrics.llm_input_tokens} currency={profile.currency} />

        <div className="fv-card flex flex-col justify-between gap-2 p-4 text-xs">
          <div>
            <span className="text-[11px] font-semibold text-navy-muted">
              Outstanding Demo Invoices &amp; Overage
            </span>
            <strong className="mt-1 block font-display text-xl font-bold text-navy">
              {outstandingInvoices.length} Open / Past Due
            </strong>
            <span className="mt-0.5 block font-mono text-[11px] text-coral-deep">
              Est. Overage:{' '}
              {formatMinorCurrency(usageSummary.totalEstimatedOverageMinorUnits, profile.currency)}
            </span>
          </div>
          <div className="flex flex-wrap gap-2 border-t border-navy/10 pt-2">
            <Link
              to="/app/billing/payment-methods"
              className="font-semibold text-navy hover:text-coral-deep"
            >
              Payment Previews
            </Link>
            <Link
              to="/app/billing/transactions"
              className="font-semibold text-coral-deep hover:underline"
            >
              Transactions
            </Link>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <BillingNotificationPanel workspaceId={activeWorkspace.id} />
        </div>

        <section className="fv-card space-y-3 p-5 text-xs lg:col-span-6">
          <div className="flex items-center justify-between border-b border-navy/10 pb-2.5">
            <strong className="font-display text-base font-semibold text-navy">
              Recent Simulated Billing Activity
            </strong>
            <Link
              to="/app/billing/alerts"
              className="inline-flex items-center gap-1 font-semibold text-coral-deep hover:underline"
            >
              <Bell className="h-3 w-3" aria-hidden="true" />
              Alerts &amp; Budgets
            </Link>
          </div>
          <ul className="space-y-2">
            {wsActivity.slice(0, 5).map((act) => (
              <li key={act.id} className="rounded-xl border border-navy/10 bg-frost/65 p-3">
                <div className="flex items-center justify-between">
                  <strong className="text-navy">{act.category}</strong>
                  <span className="text-[10px] text-navy-muted">{act.timestampLabel}</span>
                </div>
                <p className="mt-0.5 text-[11px] text-navy-muted">
                  {act.summary} ({act.actor})
                </p>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <Suspense fallback={<LoadingSkeleton />}>
        <BillingAnalyticsPanel events={workspaceEvents} invoices={wsInvoices} />
      </Suspense>
    </div>
  );
}
