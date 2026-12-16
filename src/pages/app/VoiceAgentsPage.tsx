import { ModulePreview } from '@/components/shared/ModulePreview';

export default function VoiceAgentsPage(): JSX.Element {
  return (
    <ModulePreview
      eyebrow="Voice Intelligence"
      title="Voice Agent Studio"
      purpose="Configure multilingual voice agent personas, prompt guardrails, escalation rules, and call consent disclosures for logistics workflows."
      highlights={[
        { label: 'Supported Languages', value: '4 Languages' },
        { label: 'Agent Modes', value: 'Inbound & Outbound' },
        { label: 'Safety Guardrail', value: 'Human Approval Ready' },
      ]}
      plannedCapabilities={[
        'Configure English, Tamil, Hindi, and Kannada pronunciation dictionaries and glossaries.',
        'Bind authorized logistics actions such as ETA updates, breakdown logging, and depot alerts.',
        'Define human handoff thresholds based on delay severity or repair authorization cost.',
        'Preview simulated call flows and regression-test prompt templates before deployment.',
      ]}
    />
  );
}
