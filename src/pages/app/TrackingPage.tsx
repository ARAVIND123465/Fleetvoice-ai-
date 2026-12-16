import { ModulePreview } from '@/components/shared/ModulePreview';

export default function TrackingPage(): JSX.Element {
  return (
    <ModulePreview
      eyebrow="Logistics Operations"
      title="Live Fleet Tracking"
      purpose="Visualize live corridor positions, stationary vehicle alerts, and voice-verified exception statuses across active regional routes."
      highlights={[
        { label: 'Corridor Map', value: 'Exception Pins' },
        { label: 'Stoppage Alerts', value: 'Auto Voice Outreach' },
        { label: 'Depot Visibility', value: 'Live Route Status' },
      ]}
      plannedCapabilities={[
        'Inspect GPS corridor pins alongside active driver conversation outcomes.',
        'Automatically launch a driver check-in call when an unscheduled stoppage is detected.',
        'Overlay regional depot availability and alternate recovery vehicle proximity.',
        'Filter map corridors by delay risk, breakdown state, or cold-chain alerts.',
      ]}
    />
  );
}
