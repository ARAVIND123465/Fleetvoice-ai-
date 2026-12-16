import { ModulePreview } from '@/components/shared/ModulePreview';

export default function IncidentsPage(): JSX.Element {
  return (
    <ModulePreview
      eyebrow="Logistics Operations"
      title="Incident Management"
      purpose="Resolve roadside breakdowns, freight delays, warehouse wait times, and failed deliveries from detection through verified closure."
      highlights={[
        { label: 'Lifecycle', value: 'Detect to Resolve' },
        { label: 'Recovery Plans', value: 'Replacement Dispatch' },
        { label: 'Human Control', value: 'Dispatcher Sign-Off' },
      ]}
      plannedCapabilities={[
        'Track every exception through structured stages from detection to verified resolution.',
        'Attach voice call transcripts, towing dispatches, and revised customer ETAs to tickets.',
        'Route sensitive recovery actions to dispatch leads in the Approval Center.',
        'Measure resolution timelines across vehicle categories and transport lanes.',
      ]}
    />
  );
}
