import { useState } from 'react';
import { Lock, RotateCcw, ShieldBan } from 'lucide-react';
import { hasPlatformPermission } from '@/services/platformAuth.service';
import { useSuperAdminStore } from '@/stores/superAdmin.store';
import type { PlatformOrganization } from '@/types/superAdmin.types';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { SuspensionDialog } from './SuspensionDialog';

export function OrganizationDetailPanel({
  organization,
}: {
  organization: PlatformOrganization;
}): JSX.Element {
  const role = useSuperAdminStore((s) => s.platformSession.role);
  const suspendOrganization = useSuperAdminStore((s) => s.suspendOrganization);
  const reactivateOrganization = useSuperAdminStore((s) => s.reactivateOrganization);

  const [showSuspendModal, setShowSuspendModal] = useState(false);

  const canSuspend = hasPlatformPermission(role, 'platform.orgs.suspend');

  return (
    <div className="space-y-5 text-xs">
      <div className="rounded-2xl border border-powder-deep/35 bg-powder-soft/30 p-4 text-navy">
        <strong className="inline-flex items-center gap-1.5">
          <Lock className="h-3.5 w-3.5 text-coral-deep" aria-hidden="true" />
          Tenant Data Privacy Boundary
        </strong>
        <p className="mt-0.5 text-navy-muted">{organization.tenantPrivacyNotice}</p>
      </div>

      <section className="fv-card space-y-4 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-navy/10 pb-4">
          <div>
            <span className="font-mono text-[11px] font-bold text-coral-deep">
              {organization.id} · Workspace {organization.workspaceId}
            </span>
            <h2 className="mt-0.5 font-display text-2xl font-semibold text-navy">
              {organization.name}
            </h2>
            <p className="text-navy-muted">
              {organization.industry} · {organization.region} · Owner Contact:{' '}
              {organization.ownerEmail}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge
              tone={
                organization.lifecycleStatus === 'Active'
                  ? 'success'
                  : organization.lifecycleStatus === 'Suspended'
                    ? 'coral'
                    : 'powder'
              }
            >
              {organization.lifecycleStatus}
            </StatusBadge>
            {canSuspend ? (
              organization.lifecycleStatus === 'Suspended' ? (
                <button
                  type="button"
                  onClick={() =>
                    reactivateOrganization(organization.id, 'Reactivated after operator review')
                  }
                  className="btn-primary inline-flex items-center gap-1.5 text-xs"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Reactivate Workspace
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowSuspendModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-coral-deep px-3.5 py-2 font-semibold text-frost hover:opacity-90"
                >
                  <ShieldBan className="h-3.5 w-3.5" aria-hidden="true" />
                  Suspend Workspace
                </button>
              )
            ) : null}
          </div>
        </div>

        {organization.suspensionReason ? (
          <div role="status" className="rounded-xl bg-coral-soft/25 p-3 text-navy">
            <strong>Suspension Audit Note:</strong> {organization.suspensionReason}
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-navy/10 bg-frost/60 p-3">
            <span className="text-[10px] uppercase text-navy-muted">Simulated Fleet Size</span>
            <strong className="mt-0.5 block text-sm text-navy">
              {organization.vehicleCount} vehicles / {organization.driverCount} drivers
            </strong>
          </div>
          <div className="rounded-xl border border-navy/10 bg-frost/60 p-3">
            <span className="text-[10px] uppercase text-navy-muted">Monthly Voice Volume</span>
            <strong className="mt-0.5 block text-sm text-navy">
              {organization.monthlyCallVolume.toLocaleString()} simulated calls
            </strong>
          </div>
          <div className="rounded-xl border border-navy/10 bg-frost/60 p-3">
            <span className="text-[10px] uppercase text-navy-muted">Est. Revenue vs Infra</span>
            <strong className="mt-0.5 block font-mono text-sm text-navy">
              ${organization.estMonthlyRevenueUsd} / ${organization.estMonthlyPlatformCostUsd}
            </strong>
          </div>
          <div className="rounded-xl border border-navy/10 bg-frost/60 p-3">
            <span className="text-[10px] uppercase text-navy-muted">Platform Health Score</span>
            <strong className="mt-0.5 block text-sm text-navy">
              {organization.healthScore}/100
            </strong>
          </div>
        </div>
      </section>

      {showSuspendModal ? (
        <SuspensionDialog
          organizationName={organization.name}
          onCancel={() => setShowSuspendModal(false)}
          onConfirm={(reason) => {
            const res = suspendOrganization(organization.id, reason);
            if (res.ok) setShowSuspendModal(false);
            return res;
          }}
        />
      ) : null}
    </div>
  );
}
