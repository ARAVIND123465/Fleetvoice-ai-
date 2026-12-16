import { ModulePreview } from '@/components/shared/ModulePreview';

export default function KnowledgeBasePage(): JSX.Element {
  return (
    <ModulePreview
      eyebrow="AI and Automation"
      title="Knowledge Base"
      purpose="Maintain Standard Operating Procedures, depot gate instructions, cold-chain escalation playbooks, and roadside partner policies used by voice agents."
      highlights={[
        { label: 'Document Sources', value: 'SOPs & Playbooks' },
        { label: 'Grounding', value: 'Policy Verified' },
        { label: 'Regional Rules', value: 'Depot-Specific' },
      ]}
      plannedCapabilities={[
        'Upload regional depot dock procedures, shift contacts, and roadside assistance rules.',
        'Organize multilingual response guidelines by corridor, cargo type, and customer tier.',
        'Keep voice agent responses aligned with approved operations manuals.',
        'Version and audit policy changes before publishing to active agents.',
      ]}
    />
  );
}
