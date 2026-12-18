import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { PageHeader } from '@/components/shared/PageHeader';
import { OrganizationDetailPanel } from '@/components/superadmin/OrganizationDetailPanel';
import { PlatformGuard } from '@/components/superadmin/PlatformGuard';
import { useSuperAdminStore } from '@/stores/superAdmin.store';

export default function OrganizationDetailPage(): JSX.Element {
  const { organizationId } = useParams();
  const organizations = useSuperAdminStore((s) => s.organizations);
  const organization = organizations.find((o) => o.id === organizationId) ?? null;

  return (
    <PlatformGuard permission="platform.orgs.view" areaName="Organization Account Summary">
      <div className="space-y-6">
        <PageHeader
          eyebrow="Organization Detail"
          title={organization ? organization.name : 'Organization Not Found'}
          description="Inspect aggregate telemetry, subscription status, and suspension controls."
          badgeLabel="Tenant Privacy Enforced"
          badgeTone="coral"
          actions={
            <Link
              to="/superadmin/organizations"
              className="inline-flex items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3.5 py-2 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              All Organizations
            </Link>
          }
        />

        {organization ? (
          <OrganizationDetailPanel organization={organization} />
        ) : (
          <div className="fv-card p-6 text-xs text-navy">
            Organization record <code>{organizationId}</code> was not found in simulated registry.
          </div>
        )}
      </div>
    </PlatformGuard>
  );
}
