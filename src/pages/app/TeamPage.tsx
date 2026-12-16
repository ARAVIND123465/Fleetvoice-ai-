import { ModulePreview } from '@/components/shared/ModulePreview';

export default function TeamPage(): JSX.Element {
  return (
    <ModulePreview
      eyebrow="Workspace"
      title="Team Management"
      purpose="Manage workspace members, pending invitations, and organization-level role assignments across dispatchers, fleet managers, and analysts."
      highlights={[
        { label: 'Role Matrix', value: '7 Organization Roles' },
        { label: 'Onboarding Sync', value: 'Seeded Invitations' },
        { label: 'Access Boundary', value: 'Org-Level Only' },
      ]}
      plannedCapabilities={[
        'Invite dispatchers, fleet managers, analysts, and viewers into specific workspaces.',
        'Assign least-privilege roles aligned with voice approval and billing responsibilities.',
        'Track pending invitations and revoke access cleanly when team shifts change.',
        'Separate organization member roles strictly from platform-level administration.',
      ]}
    />
  );
}
