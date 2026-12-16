import { ModulePreview } from '@/components/shared/ModulePreview';

export default function AuditLogsPage(): JSX.Element {
  return (
    <ModulePreview
      eyebrow="Workspace"
      title="Audit Logs"
      purpose="Inspect chronological security and operational events across workspace switches, role changes, approval decisions, and workflow runs."
      highlights={[
        { label: 'Compliance', value: 'Immutable Trail Plan' },
        { label: 'Tracked Actors', value: 'Users & Voice Agents' },
        { label: 'Scope', value: 'Workspace Scoped' },
      ]}
      plannedCapabilities={[
        'Filter audit entries by actor, resource type, module route, and outcome status.',
        'Verify which dispatcher approved high-impact breakdown recovery actions.',
        'Track changes to voice consent notices, role permissions, and webhook subscriptions.',
        'Export structured audit records for enterprise security reviews.',
      ]}
    />
  );
}
