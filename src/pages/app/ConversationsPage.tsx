import { ModulePreview } from '@/components/shared/ModulePreview';

export default function ConversationsPage(): JSX.Element {
  return (
    <ModulePreview
      eyebrow="Voice Intelligence"
      title="Conversation History"
      purpose="Audit completed call transcripts, voice waveform timelines, structured call summaries, and downstream operational records written by FleetVoice AI."
      highlights={[
        { label: 'Transcript Retention', value: 'Searchable Archive' },
        { label: 'Audit Trail', value: 'Linked API Actions' },
        { label: 'Filtering', value: 'Language & Outcome' },
      ]}
      plannedCapabilities={[
        'Filter completed conversations by language, driver, vehicle, incident outcome, or resolution.',
        'Play back synchronized call audio waveforms alongside speaker-labeled transcripts.',
        'Inspect every TMS, depot, and customer notification triggered by a call.',
        'Export structured audit summaries for compliance and operations review.',
      ]}
    />
  );
}
