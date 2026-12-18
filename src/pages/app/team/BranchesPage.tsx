import { useMemo, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePermissions, useTeamMembers } from '@/hooks';
import { useFleetStore } from '@/stores/fleet.store';
import { useTeamStore } from '@/stores/team.store';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { BranchForm } from '@/components/administration/branches/BranchForm';
import { BranchManagementTable } from '@/components/administration/branches/BranchManagementTable';

export default function BranchesPage(): JSX.Element {
  const { activeWorkspace, workspaceMembers, workspaceBranches } = useTeamMembers();
  const { sessionUser, hasPermission } = usePermissions();
  const vehicles = useFleetStore((s) => s.vehicles);
  const createBranch = useTeamStore((s) => s.createBranch);
  const archiveBranch = useTeamStore((s) => s.archiveBranch);

  const [banner, setBanner] = useState<string | null>(null);
  const wsVehicles = useMemo(
    () => vehicles.filter((v) => v.workspaceId === activeWorkspace.id),
    [vehicles, activeWorkspace.id],
  );
  const canManage = hasPermission('organization.update');

  return (
    <PageContainer className="max-w-[1440px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Regional Offices`}
        title="Regional Offices & Branches"
        description="Manage corridor offices linking existing depots, warehouses, assigned members, and scoped vehicles cleanly without duplicating location data."
        badgeLabel={`${workspaceBranches.length} Offices`}
        badgeTone="powder"
        actions={
          <Link
            to="/app/team"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Team Overview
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
          onSubmitValues={(vals) => {
            const br = createBranch(activeWorkspace.id, vals, sessionUser.fullName);
            setBanner(`Created regional office "${br.name}".`);
          }}
        />
      ) : null}

      <BranchManagementTable
        branches={workspaceBranches}
        members={workspaceMembers}
        vehicles={wsVehicles}
        canEdit={canManage}
        onArchive={(id) => {
          archiveBranch(id, sessionUser.fullName);
          setBanner(`Archived branch ${id}.`);
        }}
      />
    </PageContainer>
  );
}
