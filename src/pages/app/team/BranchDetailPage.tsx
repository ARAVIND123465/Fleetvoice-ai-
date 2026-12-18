import { useMemo, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { INITIAL_WAREHOUSES } from '@/data/warehouses.mock';
import { usePermissions, useTeamMembers } from '@/hooks';
import { useFleetStore } from '@/stores/fleet.store';
import { useTeamStore } from '@/stores/team.store';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { BranchForm } from '@/components/administration/branches/BranchForm';

export default function BranchDetailPage(): JSX.Element {
  const { branchId } = useParams();
  const { activeWorkspace, workspaceMembers, workspaceBranches } = useTeamMembers();
  const { sessionUser, hasPermission } = usePermissions();
  const vehicles = useFleetStore((s) => s.vehicles);
  const updateBranch = useTeamStore((s) => s.updateBranch);

  const [banner, setBanner] = useState<string | null>(null);

  const branch = workspaceBranches.find((b) => b.id === branchId);
  const branchVehicles = useMemo(
    () =>
      branch
        ? vehicles.filter((v) => v.workspaceId === activeWorkspace.id && v.region === branch.region)
        : [],
    [vehicles, activeWorkspace.id, branch],
  );

  if (!branch) {
    return (
      <PageContainer className="max-w-[1100px]">
        <EmptyState
          title="Branch Not Found"
          description="This regional office does not belong to the active workspace."
          action={
            <Link to="/app/team/branches" className="btn-primary text-xs">
              Back to Branches
            </Link>
          }
        />
      </PageContainer>
    );
  }

  const branchMembers = workspaceMembers.filter((m) => m.branchIds.includes(branch.id));
  const linkedFacilities = INITIAL_WAREHOUSES.filter((w) =>
    branch.linkedWarehouseIds.includes(w.id),
  );
  const canManage = hasPermission('organization.update');

  return (
    <PageContainer className="max-w-[1280px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · ${branch.id}`}
        title={branch.name}
        description={`${branch.region} · ${branch.demoAddress} · ${branch.timeZone}`}
        badgeLabel={branch.status}
        badgeTone={branch.status === 'Operational' ? 'success' : 'coral'}
        actions={
          <Link
            to="/app/team/branches"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All Branches
          </Link>
        }
      />

      {banner ? (
        <div
          role="status"
          className="rounded-2xl border border-powder-deep/35 bg-powder-soft/40 px-4 py-3 text-xs font-semibold text-navy"
        >
          {banner}
        </div>
      ) : null}

      {canManage ? (
        <BranchForm
          members={workspaceMembers}
          submitLabel="Save Branch Configuration"
          initialValues={{
            name: branch.name,
            region: branch.region,
            demoAddress: branch.demoAddress,
            timeZone: branch.timeZone,
            managerMemberId: branch.managerMemberId,
            operationalRegions: branch.operationalRegions,
          }}
          onSubmitValues={(vals) => {
            updateBranch(branch.id, vals, sessionUser.fullName);
            setBanner(`Updated branch "${vals.name}".`);
          }}
        />
      ) : null}

      <section className="grid grid-cols-1 gap-4 text-xs md:grid-cols-3">
        <article className="fv-card space-y-2 p-5">
          <strong className="text-navy">Assigned Members ({branchMembers.length})</strong>
          <ul className="space-y-1 text-navy-muted">
            {branchMembers.map((m) => (
              <li key={m.id}>
                <Link
                  to={`/app/team/members/${m.id}`}
                  className="font-semibold text-navy hover:underline"
                >
                  {m.fullName}
                </Link>{' '}
                · {m.jobTitle}
              </li>
            ))}
          </ul>
        </article>

        <article className="fv-card space-y-2 p-5">
          <strong className="text-navy">Regional Vehicles ({branchVehicles.length})</strong>
          <ul className="space-y-1 text-navy-muted">
            {branchVehicles.slice(0, 5).map((v) => (
              <li key={v.id}>
                <Link to={`/app/fleet/${v.id}`} className="font-semibold text-navy hover:underline">
                  {v.registrationNumber}
                </Link>{' '}
                · {v.status}
              </li>
            ))}
          </ul>
        </article>

        <article className="fv-card space-y-2 p-5">
          <strong className="text-navy">
            Linked Depots / Warehouses ({linkedFacilities.length})
          </strong>
          {linkedFacilities.length === 0 ? (
            <p className="text-navy-muted">No separate depot linked.</p>
          ) : (
            <ul className="space-y-1 text-navy-muted">
              {linkedFacilities.map((w) => (
                <li key={w.id}>
                  <Link
                    to={`/app/warehouses/${w.id}`}
                    className="font-semibold text-navy hover:underline"
                  >
                    {w.name}
                  </Link>{' '}
                  · {w.operatingHours}
                </li>
              ))}
            </ul>
          )}
        </article>
      </section>
    </PageContainer>
  );
}
