import { ModulePreview } from '@/components/shared/ModulePreview';

export default function LiveCallsPage(): JSX.Element {
  return (
    <ModulePreview
      eyebrow="Voice Intelligence"
      title="Live Calls"
      purpose="Monitor active AI-assisted conversations with drivers, customers, and warehouse dispatchers, and step into human takeover when escalation is triggered."
      highlights={[
        { label: 'Monitor Mode', value: 'Real-Time Transcripts' },
        { label: 'Intervention', value: 'One-Click Handoff' },
        { label: 'Queue Scope', value: 'Workspace Scoped' },
      ]}
      plannedCapabilities={[
        'Inspect active voice streams with live bilingual transcripts and caller verification state.',
        'Approve or pause pending system updates proposed during an ongoing breakdown call.',
        'Trigger immediate warm transfer to an operations dispatcher for high-priority exceptions.',
        'Track active telephony concurrency across regional hubs.',
      ]}
    />
  );
}
