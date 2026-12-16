import { ModulePreview } from '@/components/shared/ModulePreview';

export default function PredictionsPage(): JSX.Element {
  return (
    <ModulePreview
      eyebrow="Intelligence"
      title="Predictive Intelligence"
      purpose="Identify high-risk corridors, recurring warehouse detention bottlenecks, and early delay patterns before customer SLAs are breached."
      highlights={[
        { label: 'Risk Scoring', value: 'Lane & Depot Trends' },
        { label: 'Early Warning', value: 'Proactive Check-Ins' },
        { label: 'Bottlenecks', value: 'Dock Wait Hotspots' },
      ]}
      plannedCapabilities={[
        'Surface transport lanes with rising delay frequency or unscheduled roadside stops.',
        'Recommend proactive driver check-in calls ahead of historically congested corridors.',
        'Highlight warehouses with recurring gate wait spikes for scheduling review.',
        'Calibrate ETA buffers using verified historical transit and voice confirmation logs.',
      ]}
    />
  );
}
