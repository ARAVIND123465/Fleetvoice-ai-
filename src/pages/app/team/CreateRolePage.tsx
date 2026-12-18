import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { usePermissions } from '@/hooks/usePermissions';
import { usePermissionsStore } from '@/stores/permissions.store';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { CustomRoleBuilder } from '@/components/administration/roles/CustomRoleBuilder';
import { PermissionGuard } from '@/components/administration/permissions/PermissionGuard';

export default function CreateRolePage(): JSX.Element {
  const navigate = useNavigate();
  const { activeWorkspace, grantedSet, sessionUser } = usePermissions();
  const createCustomRole = usePermissionsStore((s) => s.createCustomRole);

  return (
    <PageContainer className="max-w-[1280px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Role Builder`}
        title="Create Custom Organization Role"
        description="Assemble custom permissions strictly from the centralized registry. New roles default to zero permissions and cannot exceed your delegation scope."
        badgeLabel="Default-Deny Builder"
        badgeTone="coral"
        actions={
          <Link
            to="/app/team/roles"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All Roles
          </Link>
        }
      />

      <PermissionGuard permission="roles.create">
        <CustomRoleBuilder
          granterAllowed={grantedSet}
          onSaveRole={(values) => {
            const res = createCustomRole({
              workspaceId: activeWorkspace.id,
              values,
              granterAllowed: grantedSet,
              actorName: sessionUser.fullName,
            });
            if (res.ok && res.role) {
              navigate(`/app/team/roles/${res.role.id}`);
            }
            return res;
          }}
        />
      </PermissionGuard>
    </PageContainer>
  );
}
