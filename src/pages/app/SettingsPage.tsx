import { ModulePreview } from '@/components/shared/ModulePreview';

export default function SettingsPage(): JSX.Element {
  return (
    <ModulePreview
      eyebrow="Workspace"
      title="Workspace Settings"
      purpose="Configure organization profile defaults, operating hours, voice recording consent notices, and escalation policies for the active workspace."
      highlights={[
        { label: 'Configuration', value: 'Onboarding Seeded' },
        { label: 'Hours & Escalation', value: 'Policy Controls' },
        { label: 'Compliance', value: 'Recording Disclosures' },
      ]}
      plannedCapabilities={[
        'Update workspace name, regional time zone, and primary operations contact details.',
        'Configure business operating hours and after-hours dispatcher escalation rules.',
        'Manage mandatory automated call recording consent announcements per region.',
        'Review workspace-level data retention and notification delivery preferences.',
      ]}
    />
  );
}
