import { ModulePreview } from '@/components/shared/ModulePreview';

export default function IntegrationsPage(): JSX.Element {
  return (
    <ModulePreview
      eyebrow="Workspace"
      title="Integrations"
      purpose="Configure workspace connections for TMS platforms, GPS telematics feeds, ERP order records, messaging channels, webhooks, and MCP servers."
      highlights={[
        { label: 'Directory Scope', value: 'TMS, GPS, ERP & CRM' },
        { label: 'Developer Hooks', value: 'REST APIs & Webhooks' },
        { label: 'Security', value: 'Admin Restricted' },
      ]}
      plannedCapabilities={[
        'Manage workspace-level TMS, GPS, and telematics connectors planned for production.',
        'Register outbound webhook endpoints for incident updates and completed call payloads.',
        'Configure authorized MCP server tool scopes for automated logistics actions.',
        'Audit integration sync health without exposing raw secrets in browser state.',
      ]}
    />
  );
}
