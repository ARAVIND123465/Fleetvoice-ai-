import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePermissions, useTeamMembers } from '@/hooks';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { EffectivePermissionViewer } from '@/components/administration/permissions/EffectivePermissionViewer';
import { PermissionMatrix } from '@/components/administration/permissions/PermissionMatrix';

export default function PermissionMatrixPage(): JSX.Element {
  const { activeWorkspace, workspaceMembers, workspaceRoles } = useTeamMembers();
  const { inspectedMember, setInspectedMemberId } = usePermissions();

  return (
    <PageContainer className="max-w-[1440px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Access Governance`}
        title="Interactive Permission Matrix & Effective Inspector"
        description="Compare organization roles side by side and inspect effective permissions, grant sources, regional constraints, and safety precedence per employee."
        badgeLabel="Frontend Policy Simulation"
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

      <EffectivePermissionViewer
        members={workspaceMembers}
        roles={workspaceRoles}
        selectedMemberId={inspectedMember?.id ?? workspaceMembers[0]?.id ?? ''}
        onSelectMember={setInspectedMemberId}
      />

      <PermissionMatrix roles={workspaceRoles} />
    </PageContainer>
  );
}
