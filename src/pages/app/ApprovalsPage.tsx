import { ModulePreview } from '@/components/shared/ModulePreview';

export default function ApprovalsPage(): JSX.Element {
  return (
    <ModulePreview
      eyebrow="AI and Automation"
      title="Approval Center"
      purpose="Review and authorize sensitive FleetVoice AI recommendations—such as replacement truck dispatches, tow authorizations, and major ETA revisions—before execution."
      highlights={[
        { label: 'Governance', value: 'Human-in-the-Loop' },
        { label: 'Response Context', value: 'Call + Transcript' },
        { label: 'SLA Alerts', value: 'Priority Queue' },
      ]}
      plannedCapabilities={[
        'Review proposed operational actions alongside verified driver call transcripts.',
        'Approve, modify, or reject replacement dispatches and recovery expenses in one view.',
        'Set monetary and SLA thresholds that require mandatory manager sign-off.',
        'Log approver identity and decision timestamps for full operational accountability.',
      ]}
    />
  );
}
