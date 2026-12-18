import { hasPlatformPermission } from '@/services/platformAuth.service';
import { useSuperAdminStore } from '@/stores/superAdmin.store';
import type { PlatformSubscriptionRecord } from '@/types/superAdmin.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function SubscriptionManagementTable(): JSX.Element {
  const subscriptions = useSuperAdminStore((s) => s.subscriptions);
  const role = useSuperAdminStore((s) => s.platformSession.role);
  const updateSubscriptionPlanOrStatus = useSuperAdminStore(
    (s) => s.updateSubscriptionPlanOrStatus,
  );

  const canManage = hasPlatformPermission(role, 'platform.subscriptions.manage');

  return (
    <div className="fv-card overflow-x-auto p-0 text-xs">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-navy/10 bg-frost/75 text-[10px] uppercase text-navy-muted">
            <th className="px-4 py-3 font-semibold">Subscription</th>
            <th className="px-4 py-3 font-semibold">Organization</th>
            <th className="px-4 py-3 font-semibold">Plan &amp; Version</th>
            <th className="px-4 py-3 font-semibold">Status</th>
            <th className="px-4 py-3 font-semibold">Usage / Est. MRR</th>
            <th className="px-4 py-3 font-semibold">Lifecycle Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-navy/10">
          {subscriptions.map((sub) => (
            <tr key={sub.id} className="hover:bg-frost/50">
              <td className="px-4 py-3">
                <strong className="font-mono text-navy">{sub.id}</strong>
                <span className="block text-[10px] text-navy-muted">
                  Renews: {sub.renewalDateLabel}
                </span>
              </td>
              <td className="px-4 py-3 font-semibold text-navy">{sub.organizationName}</td>
              <td className="px-4 py-3 text-navy">
                <strong>{sub.planName}</strong>
                <span className="block text-[10px] text-navy-muted">
                  {sub.versionTag} · {sub.entitlementSummary}
                </span>
              </td>
              <td className="px-4 py-3">
                <StatusBadge
                  tone={
                    sub.status === 'Active'
                      ? 'success'
                      : sub.status === 'Past Due' || sub.status === 'Suspended'
                        ? 'coral'
                        : 'powder'
                  }
                >
                  {sub.status}
                </StatusBadge>
              </td>
              <td className="px-4 py-3 font-mono text-navy">
                {sub.usagePct}% · ${sub.mrrUsd}/mo (Sim)
              </td>
              <td className="px-4 py-3">
                {canManage ? (
                  <select
                    aria-label={`Change status for ${sub.organizationName}`}
                    value={sub.status}
                    onChange={(e) =>
                      updateSubscriptionPlanOrStatus(
                        sub.id,
                        { status: e.target.value as PlatformSubscriptionRecord['status'] },
                        `Platform billing status adjusted to ${e.target.value}`,
                      )
                    }
                    className="rounded-lg border border-navy/15 bg-frost/75 px-2.5 py-1 text-navy"
                  >
                    <option value="Active">Active</option>
                    <option value="Trial">Trial</option>
                    <option value="Past Due">Past Due</option>
                    <option value="Suspended">Suspended</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                ) : (
                  <span className="text-navy-muted">Read-only</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
