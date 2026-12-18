import { useState } from 'react';
import { ArrowLeft, PauseCircle, PlayCircle, RefreshCw, XOctagon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePlanEntitlements, useSubscription, useUsageMetrics } from '@/hooks';
import { useAuthStore } from '@/stores/auth.store';
import type { SubscriptionTierId } from '@/types/subscription.types';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { BillingPermissionGuard } from '@/components/billing/entitlements/BillingPermissionGuard';
import { CurrentSubscriptionCard } from '@/components/billing/subscription/CurrentSubscriptionCard';
import { SubscriptionChangeWizard } from '@/components/billing/subscription/SubscriptionChangeWizard';

export default function SubscriptionPage(): JSX.Element {
  const {
    activeWorkspace,
    subscription,
    currentPlan,
    workspaceChangeHistory,
    applyPlanChange,
    pauseSubscription,
    scheduleCancellation,
    reactivateSubscription,
    previewRenewal,
  } = useSubscription();
  const { profile, resourceCounts, usageSummary } = useUsageMetrics();
  const { canBillingAction } = usePlanEntitlements();
  const actorName = useAuthStore((s) => s.user.fullName);

  const [wizardTarget, setWizardTarget] = useState<SubscriptionTierId | null>(null);
  const [lifecycleModal, setLifecycleModal] = useState<'pause' | 'cancel' | null>(null);
  const [reason, setReason] = useState('Seasonal linehaul schedule adjustment (Simulation)');
  const [banner, setBanner] = useState<string | null>(null);

  const canManage = canBillingAction('manage:subscription');

  return (
    <PageContainer className="max-w-[1380px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Lifecycle Controls`}
        title="Subscription Lifecycle Management"
        description="Inspect current subscription status, period bounds, renewal previews, plan changes, pause controls, or cancellation scheduling safely in simulation mode."
        badgeLabel="Simulated Lifecycle"
        badgeTone="powder"
        actions={
          <>
            <Link
              to="/app/billing"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Billing Overview
            </Link>
            {canManage ? (
              <button
                type="button"
                onClick={() => setWizardTarget(subscription.planId)}
                className="btn-primary text-xs"
              >
                Review Plan Changes
              </button>
            ) : null}
          </>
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

      <CurrentSubscriptionCard
        subscription={subscription}
        plan={currentPlan}
        billingContactEmail={profile.billingContactEmailPlaceholder}
      />

      <BillingPermissionGuard permission="manage:subscription">
        <section className="fv-card space-y-3 p-5 text-xs">
          <strong className="block font-display text-base font-semibold text-navy">
            Administrative Subscription Actions (Confirmation Enforced)
          </strong>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                previewRenewal(activeWorkspace.id);
                setBanner(`Previewed renewal period extension for ${subscription.id}.`);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-navy/15 bg-frost px-3 py-2 font-semibold text-navy hover:bg-powder-soft"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Preview Renewal
            </button>

            {subscription.status === 'Paused' ||
            subscription.status === 'Cancellation scheduled' ? (
              <button
                type="button"
                onClick={() => {
                  reactivateSubscription(activeWorkspace.id);
                  setBanner(`Reactivated simulated subscription ${subscription.id}.`);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-success px-3 py-2 font-semibold text-frost"
              >
                <PlayCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Reactivate Subscription
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setLifecycleModal('pause')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 py-2 font-semibold text-navy hover:bg-powder-soft"
                >
                  <PauseCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  Pause Subscription
                </button>
                <button
                  type="button"
                  onClick={() => setLifecycleModal('cancel')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-coral-deep/35 bg-coral-soft/45 px-3 py-2 font-semibold text-coral-ink"
                >
                  <XOctagon className="h-3.5 w-3.5" aria-hidden="true" />
                  Schedule Cancellation
                </button>
              </>
            )}
          </div>
        </section>
      </BillingPermissionGuard>

      {wizardTarget ? (
        <SubscriptionChangeWizard
          subscription={subscription}
          initialTargetPlanId={wizardTarget}
          initialCycle={subscription.billingCycle}
          currentCounts={{
            voiceAgents: resourceCounts.activeVoiceAgents,
            vehicles: resourceCounts.activeVehicles,
            teamMembers: resourceCounts.teamMembers,
            voiceMinutesUsed: usageSummary.metrics.voice_call_minutes.consumedQuantity,
          }}
          onCancel={() => setWizardTarget(null)}
          onConfirmChange={(res) => {
            applyPlanChange({
              workspaceId: activeWorkspace.id,
              targetPlanId: res.targetPlanId,
              targetCycle: res.targetCycle,
              exceedsDowngradeLimits: res.exceedsDowngradeLimits,
              limitWarnings: res.limitWarnings,
              prorationMinorUnits: res.prorationMinorUnits,
              actorName,
            });
            setWizardTarget(null);
            setBanner(`Applied simulated transition to ${res.targetPlanId.toUpperCase()} tier.`);
          }}
        />
      ) : null}

      {workspaceChangeHistory.length > 0 ? (
        <section className="fv-card space-y-2 p-5 text-xs">
          <strong className="font-display text-base font-semibold text-navy">
            Subscription Plan Change Log ({workspaceChangeHistory.length})
          </strong>
          <ul className="space-y-2">
            {workspaceChangeHistory.map((chg) => (
              <li key={chg.id} className="rounded-xl border border-navy/10 bg-frost/70 p-3">
                <strong>
                  {chg.fromPlanId} → {chg.toPlanId} ({chg.targetCycle})
                </strong>{' '}
                · Requested by {chg.requestedBy} · Effective: {chg.effectiveDatePreview}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <Dialog open={Boolean(lifecycleModal)} onOpenChange={(o) => !o && setLifecycleModal(null)}>
        <DialogContent>
          <DialogTitle>
            {lifecycleModal === 'pause'
              ? 'Confirm Simulated Subscription Pause'
              : 'Confirm Simulated Cancellation Schedule'}
          </DialogTitle>
          <DialogDescription>
            {lifecycleModal === 'pause'
              ? 'Pausing records a temporary hold preview. Critical incident workflows and historical records remain accessible.'
              : 'Scheduling cancellation queues end-of-period termination preview. Zero real billing or data deletion occurs.'}
          </DialogDescription>
          <label className="mt-3 block space-y-1 text-xs font-semibold text-navy">
            <span>Reason / Audit Note</span>
            <input
              type="text"
              aria-label="Subscription lifecycle change reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
            />
          </label>
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setLifecycleModal(null)}
              className="rounded-xl border border-navy/15 px-3 py-1.5 text-xs font-semibold text-navy"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (lifecycleModal === 'pause') {
                  pauseSubscription(activeWorkspace.id, reason);
                  setBanner(`Paused simulated subscription ${subscription.id}.`);
                } else {
                  scheduleCancellation(activeWorkspace.id, reason);
                  setBanner(
                    `Scheduled end-of-period cancellation preview for ${subscription.renewalDateIso}.`,
                  );
                }
                setLifecycleModal(null);
              }}
              className="btn-primary text-xs"
            >
              {lifecycleModal === 'pause' ? 'Confirm Pause' : 'Confirm Cancellation Schedule'}
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}
