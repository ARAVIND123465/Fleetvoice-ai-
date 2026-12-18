import {
  Activity,
  AlertTriangle,
  Bot,
  Building2,
  CreditCard,
  Flag,
  LifeBuoy,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { calculatePlatformEconomics } from '@/services/platformAnalytics.service';
import { useSuperAdminStore } from '@/stores/superAdmin.store';
import { PageHeader } from '@/components/shared/PageHeader';
import { OrganizationTable } from '@/components/superadmin/OrganizationTable';
import { PlatformStatCard } from '@/components/superadmin/PlatformStatCard';
import { RevenueMarginPanel } from '@/components/superadmin/RevenueMarginPanel';

export default function SuperAdminDashboardPage(): JSX.Element {
  const organizations = useSuperAdminStore((s) => s.organizations);
  const users = useSuperAdminStore((s) => s.users);
  const subscriptions = useSuperAdminStore((s) => s.subscriptions);
  const incidents = useSuperAdminStore((s) => s.incidents);
  const supportTickets = useSuperAdminStore((s) => s.supportTickets);
  const featureFlags = useSuperAdminStore((s) => s.featureFlags);

  const economics = calculatePlatformEconomics(organizations, subscriptions);
  const activeOrgs = organizations.filter((o) => o.lifecycleStatus === 'Active').length;
  const trialOrgs = organizations.filter((o) => o.lifecycleStatus === 'Trial').length;
  const totalCalls = organizations.reduce((sum, o) => sum + o.monthlyCallVolume, 0);
  const totalVehicles = organizations.reduce((sum, o) => sum + o.vehicleCount, 0);
  const openTickets = supportTickets.filter((t) => t.status !== 'Resolved').length;
  const activeIncidents = incidents.filter((i) => i.status !== 'Resolved').length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="FleetVoice SaaS Control Plane"
        title="Platform Operations Dashboard"
        description="Aggregate cross-customer operational visibility across organizations, active subscriptions, infrastructure health, and feature rollouts. All metrics remain simulated."
        badgeLabel="Internal Operator Portal · Simulated"
        badgeTone="coral"
        actions={
          <>
            <Link
              to="/superadmin/organizations"
              className="rounded-xl border border-navy/15 bg-surface px-3.5 py-2 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              Manage Organizations
            </Link>
            <Link to="/superadmin/feature-flags" className="btn-primary text-xs">
              Feature Flags ({featureFlags.length})
            </Link>
          </>
        }
      />

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <PlatformStatCard
          label="Total Organizations"
          value={organizations.length}
          sublabel={`${activeOrgs} active · ${trialOrgs} trial`}
          icon={Building2}
        />
        <PlatformStatCard
          label="Tracked Identities"
          value={users.length}
          sublabel="Cross-tenant directory preview"
          icon={Users}
        />
        <PlatformStatCard
          label="Total Managed Fleet"
          value={totalVehicles}
          sublabel={`${totalCalls.toLocaleString()} monthly voice calls (Sim)`}
          icon={Bot}
        />
        <PlatformStatCard
          label="Open Support / Incidents"
          value={`${openTickets} / ${activeIncidents}`}
          sublabel="Redacted tickets / SaaS incidents"
          icon={openTickets > 0 ? LifeBuoy : AlertTriangle}
          accentCoral={activeIncidents > 0}
        />
        <PlatformStatCard
          label="Active Paid MRR (Sim)"
          value={`$${economics.activePaidMRRUsd.toLocaleString()}`}
          sublabel="Excludes trials & suspended"
          icon={CreditCard}
        />
        <PlatformStatCard
          label="Est. Contribution Margin"
          value={`${economics.contributionMarginPct}%`}
          sublabel="Revenue minus direct AI/telephony cost"
          icon={Activity}
        />
        <PlatformStatCard
          label="Global Feature Flags"
          value={featureFlags.filter((f) => f.enabledGlobally).length}
          sublabel={`${featureFlags.length} total configurable toggles`}
          icon={Flag}
        />
        <PlatformStatCard
          label="Platform Incidents"
          value={incidents.length}
          sublabel="Separated from customer truck issues"
          icon={AlertTriangle}
        />
      </section>

      <RevenueMarginPanel />

      <section className="space-y-3">
        <h3 className="font-display text-lg font-semibold text-navy">
          Customer Organizations Snapshot
        </h3>
        <OrganizationTable organizations={organizations} />
      </section>
    </div>
  );
}
