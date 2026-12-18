import { PageHeader } from '@/components/shared/PageHeader';
import { PlatformGuard } from '@/components/superadmin/PlatformGuard';
import { SupportTicketWorkspace } from '@/components/superadmin/SupportTicketWorkspace';

export default function PlatformSupportPage(): JSX.Element {
  return (
    <PlatformGuard permission="platform.support.view" areaName="Customer Support Desk">
      <div className="space-y-6">
        <PageHeader
          eyebrow="Platform Support Operations"
          title="Support Desk & Escalations"
          description="Resolve customer inquiries using redacted configuration context without exposing private call recordings or tenant PII."
          badgeLabel="Simulated · Redacted Summaries"
          badgeTone="powder"
        />
        <SupportTicketWorkspace />
      </div>
    </PlatformGuard>
  );
}
