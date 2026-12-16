import { ModulePreview } from '@/components/shared/ModulePreview';

export default function AnalyticsPage(): JSX.Element {
  return (
    <ModulePreview
      eyebrow="Intelligence"
      title="Analytics"
      purpose="Measure voice call resolution rates, dispatcher time saved, language distribution, and exception turnaround times across workspaces."
      highlights={[
        { label: 'Call Outcomes', value: 'Resolution Trends' },
        { label: 'Language Split', value: 'EN / TA / HI / KN' },
        { label: 'Efficiency', value: 'Hours Saved' },
      ]}
      plannedCapabilities={[
        'Analyze call volumes, AI resolution shares, and human escalation patterns over time.',
        'Break down driver responsiveness and call durations across regional languages.',
        'Track exception resolution speed from initial trigger to verified depot closure.',
        'Schedule weekly operational digests for transportation and fleet leadership.',
      ]}
    />
  );
}
