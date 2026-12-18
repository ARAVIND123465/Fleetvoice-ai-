import { useMemo, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePlanEntitlements } from '@/hooks/usePlanEntitlements';
import { useBillingStore } from '@/stores/billing.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { BillingNotificationPanel } from '@/components/billing/alerts/BillingNotificationPanel';
import { BudgetConfigurationPanel } from '@/components/billing/alerts/BudgetConfigurationPanel';
import { UsageAlertForm } from '@/components/billing/alerts/UsageAlertForm';
import { BillingPermissionGuard } from '@/components/billing/entitlements/BillingPermissionGuard';

export default function BillingAlertsPage(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const { canBillingAction } = usePlanEntitlements();

  const budgets = useBillingStore((s) => s.budgets);
  const alerts = useBillingStore((s) => s.alerts);
  const updateBudgetConfig = useBillingStore((s) => s.updateBudgetConfig);
  const createBillingAlert = useBillingStore((s) => s.createBillingAlert);
  const toggleBillingAlert = useBillingStore((s) => s.toggleBillingAlert);

  const [banner, setBanner] = useState<string | null>(null);

  const wsBudget = useMemo(
    () => budgets.find((b) => b.workspaceId === activeWorkspace.id) ?? budgets[0],
    [budgets, activeWorkspace.id],
  );
  const wsAlerts = useMemo(
    () => alerts.filter((a) => a.workspaceId === activeWorkspace.id),
    [alerts, activeWorkspace.id],
  );

  const canManageAlerts = canBillingAction('manage:alerts');

  return (
    <PageContainer className="max-w-[1400px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Budget Guardrails`}
        title="Usage Alerts & Budget Controls"
        description="Configure soft budget caps and allowance threshold rules routed to the in-app Notification Center without ever emailing or SMSing externally."
        badgeLabel="In-App Notifications Only"
        badgeTone="powder"
        actions={
          <Link
            to="/app/billing"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Billing Overview
          </Link>
        }
      />

      {banner ? (
        <div
          role="status"
          className="rounded-2xl border border-powder-deep/35 bg-powder-soft/45 px-4 py-3 text-xs font-semibold text-navy"
        >
          {banner}
        </div>
      ) : null}

      <BudgetConfigurationPanel
        budget={wsBudget}
        canEdit={canManageAlerts}
        onUpdateBudget={(patch) => updateBudgetConfig(activeWorkspace.id, patch)}
      />

      <BillingPermissionGuard permission="manage:alerts">
        <UsageAlertForm
          onCreateAlert={(vals) => {
            const added = createBillingAlert(activeWorkspace.id, vals);
            setBanner(
              `Saved alert rule "${added.name}" and published in-app notification preview.`,
            );
          }}
        />
      </BillingPermissionGuard>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="fv-card space-y-3 p-5 text-xs lg:col-span-7">
          <strong className="font-display text-base font-semibold text-navy">
            Active Alert Rules ({wsAlerts.length})
          </strong>
          <ul className="space-y-2">
            {wsAlerts.map((al) => (
              <li
                key={al.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-navy/10 bg-frost/70 p-3"
              >
                <div>
                  <strong className="text-navy">{al.name}</strong>
                  <p className="text-[11px] text-navy-muted">
                    {al.triggerKind} · Meter: {al.resourceType} · Target: {al.thresholdPctOrAmount}{' '}
                    · {al.recipientRole}
                  </p>
                  {al.lastTriggeredNote ? (
                    <span className="block text-[10px] font-semibold text-coral-deep">
                      {al.lastTriggeredNote}
                    </span>
                  ) : null}
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge tone={al.enabled ? 'success' : 'coral'}>
                    {al.enabled ? 'Enabled' : 'Paused'}
                  </StatusBadge>
                  {canManageAlerts ? (
                    <button
                      type="button"
                      onClick={() => toggleBillingAlert(al.id)}
                      className="rounded-lg border border-navy/15 bg-surface px-2.5 py-1 font-semibold text-navy hover:bg-powder-soft"
                    >
                      Toggle
                    </button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </section>

        <div className="lg:col-span-5">
          <BillingNotificationPanel workspaceId={activeWorkspace.id} />
        </div>
      </div>
    </PageContainer>
  );
}
