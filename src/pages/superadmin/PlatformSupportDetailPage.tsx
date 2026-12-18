import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { PageHeader } from '@/components/shared/PageHeader';
import { PlatformGuard } from '@/components/superadmin/PlatformGuard';
import { SupportTicketWorkspace } from '@/components/superadmin/SupportTicketWorkspace';

export default function PlatformSupportDetailPage(): JSX.Element {
  const { ticketId } = useParams();

  return (
    <PlatformGuard permission="platform.support.view" areaName="Support Ticket Workspace">
      <div className="space-y-6">
        <PageHeader
          eyebrow="Ticket Triage"
          title={`Support Ticket ${ticketId ?? ''}`}
          description="Privacy-preserving support workflow with explicit audit resolution notes."
          badgeLabel="Simulated Ticket"
          badgeTone="coral"
          actions={
            <Link
              to="/superadmin/support"
              className="inline-flex items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3.5 py-2 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              All Tickets
            </Link>
          }
        />
        <SupportTicketWorkspace selectedTicketId={ticketId} />
      </div>
    </PlatformGuard>
  );
}
