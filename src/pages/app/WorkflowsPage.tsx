import { ModulePreview } from '@/components/shared/ModulePreview';

export default function WorkflowsPage(): JSX.Element {
  return (
    <ModulePreview
      eyebrow="AI and Automation"
      title="Workflow Builder"
      purpose="Design automated voice and logistics event pipelines combining telemetry triggers, multilingual calls, conditional checks, and approval gates."
      highlights={[
        { label: 'Trigger Types', value: 'GPS, TMS & Webhooks' },
        { label: 'Branching', value: 'Outcome Conditions' },
        { label: 'Retries', value: 'Fallback Escalation' },
      ]}
      plannedCapabilities={[
        'Compose no-code workflows connecting unscheduled stop triggers to driver voice outreach.',
        'Branch automation steps based on breakdown severity, cargo sensitivity, or SLA risk.',
        'Insert mandatory human approval gates before issuing costly recovery dispatches.',
        'Configure retry schedules and SMS/dispatcher escalations when calls go unanswered.',
      ]}
    />
  );
}
