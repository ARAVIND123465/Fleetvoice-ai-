import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { calculatePlatformEconomics } from '@/services/platformAnalytics.service';
import { useSuperAdminStore } from '@/stores/superAdmin.store';

export function RevenueMarginPanel(): JSX.Element {
  const reducedMotion = useReducedMotion();
  const organizations = useSuperAdminStore((s) => s.organizations);
  const subscriptions = useSuperAdminStore((s) => s.subscriptions);

  const economics = calculatePlatformEconomics(organizations, subscriptions);

  const chartData = organizations.map((org) => ({
    name: org.name.split(' ')[0],
    revenueUsd: org.estMonthlyRevenueUsd,
    infraCostUsd: org.estMonthlyPlatformCostUsd,
  }));

  return (
    <div className="space-y-4 text-xs">
      <div className="rounded-2xl border border-powder-deep/35 bg-powder-soft/30 p-4 text-navy">
        <strong>Estimated Contribution Margin Disclosure:</strong> {economics.formulaDisclosure}
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="fv-card p-4">
          <span className="text-[10px] font-bold uppercase text-navy-muted">
            Active Subscription MRR (Sim)
          </span>
          <strong className="mt-1 block font-display text-xl text-navy">
            ${economics.activePaidMRRUsd.toLocaleString()}
          </strong>
        </div>
        <div className="fv-card p-4">
          <span className="text-[10px] font-bold uppercase text-navy-muted">
            Estimated ARR Run Rate
          </span>
          <strong className="mt-1 block font-display text-xl text-navy">
            ${economics.estimatedARRUsd.toLocaleString()}
          </strong>
        </div>
        <div className="fv-card p-4">
          <span className="text-[10px] font-bold uppercase text-navy-muted">
            Direct Voice/AI Cost (Est.)
          </span>
          <strong className="mt-1 block font-display text-xl text-navy">
            ${economics.totalEstimatedPlatformCostUsd.toLocaleString()}
          </strong>
        </div>
        <div className="fv-card p-4">
          <span className="text-[10px] font-bold uppercase text-navy-muted">
            Est. Gross Contribution
          </span>
          <strong className="mt-1 block font-display text-xl text-coral-ink">
            ${economics.estimatedGrossContributionUsd.toLocaleString()} (
            {economics.contributionMarginPct}%)
          </strong>
        </div>
      </div>

      <section className="fv-card space-y-2 p-5">
        <strong className="block font-display text-base font-semibold text-navy">
          Revenue vs. Direct Infrastructure Cost per Tenant (Simulated USD/mo)
        </strong>
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--fv-line)" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--fv-navy)' }} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--fv-navy)' }} />
              <Tooltip />
              <Bar
                dataKey="revenueUsd"
                name="Subscription Revenue (Sim)"
                fill="var(--fv-navy)"
                radius={[6, 6, 0, 0]}
                isAnimationActive={!reducedMotion}
              />
              <Bar
                dataKey="infraCostUsd"
                name="Est. Direct Infra Cost"
                fill="var(--fv-coral)"
                radius={[6, 6, 0, 0]}
                isAnimationActive={!reducedMotion}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}
