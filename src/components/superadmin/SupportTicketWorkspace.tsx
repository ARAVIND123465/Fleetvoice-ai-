import { useState } from 'react';
import { ArrowUpRight, Lock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { hasPlatformPermission } from '@/services/platformAuth.service';
import { useSuperAdminStore } from '@/stores/superAdmin.store';
import type { SupportTicket } from '@/types/superAdmin.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function SupportTicketWorkspace({
  selectedTicketId,
}: {
  selectedTicketId?: string;
}): JSX.Element {
  const supportTickets = useSuperAdminStore((s) => s.supportTickets);
  const role = useSuperAdminStore((s) => s.platformSession.role);
  const updateTicketStatus = useSuperAdminStore((s) => s.updateTicketStatus);

  const [statusFilter, setStatusFilter] = useState<'All' | SupportTicket['status']>('All');
  const [noteInput, setNoteInput] = useState('');

  const canManage = hasPlatformPermission(role, 'platform.support.manage');

  const visibleTickets = supportTickets.filter(
    (t) => statusFilter === 'All' || t.status === statusFilter,
  );
  const activeTicket =
    supportTickets.find((t) => t.id === selectedTicketId) ?? visibleTickets[0] ?? null;

  return (
    <div className="space-y-4 text-xs">
      <div className="rounded-2xl border border-powder-deep/35 bg-powder-soft/30 p-4 text-navy">
        <strong className="inline-flex items-center gap-1.5">
          <Lock className="h-3.5 w-3.5 text-coral-deep" aria-hidden="true" />
          Zero Unauthorized Impersonation / Privacy Guardrail
        </strong>
        <p className="mt-0.5 text-navy-muted">
          Support desk displays redacted ticket summaries and diagnostic configuration counts only.
          Tenant call transcripts, driver phone numbers, and shipment documents are never exposed.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {(['All', 'Open', 'In Progress', 'Escalated', 'Resolved'] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`rounded-xl px-3 py-1.5 font-semibold transition-colors ${
              statusFilter === st
                ? 'bg-navy text-frost'
                : 'border border-navy/15 bg-surface text-navy hover:bg-powder-soft'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="space-y-2 lg:col-span-5">
          {visibleTickets.map((t) => (
            <Link
              key={t.id}
              to={`/superadmin/support/${t.id}`}
              className={`fv-card block space-y-1.5 p-4 transition-colors ${
                activeTicket?.id === t.id ? 'border-coral-deep/50 bg-coral-soft/10' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-bold text-coral-deep">{t.id}</span>
                <StatusBadge
                  tone={
                    t.status === 'Resolved'
                      ? 'success'
                      : t.priority === 'High' || t.priority === 'Critical'
                        ? 'coral'
                        : 'powder'
                  }
                >
                  {t.status}
                </StatusBadge>
              </div>
              <strong className="block text-navy">{t.subject}</strong>
              <span className="block text-[11px] text-navy-muted">
                {t.organizationName} · {t.category}
              </span>
            </Link>
          ))}
        </div>

        <div className="lg:col-span-7">
          {activeTicket ? (
            <section className="fv-card space-y-4 p-5">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-navy/10 pb-3">
                <div>
                  <span className="font-mono text-[11px] font-bold text-coral-deep">
                    {activeTicket.id} · {activeTicket.organizationName}
                  </span>
                  <h3 className="mt-0.5 font-display text-lg font-semibold text-navy">
                    {activeTicket.subject}
                  </h3>
                </div>
                <Link
                  to={`/superadmin/organizations/${activeTicket.organizationId}`}
                  className="inline-flex items-center gap-1 font-semibold text-coral-ink hover:underline"
                >
                  Org Summary
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>

              <p className="text-navy">{activeTicket.redactedSummary}</p>

              <div className="rounded-xl border border-navy/10 bg-frost/60 p-3 text-[11px]">
                <strong>Tenant Private Payload Access:</strong>{' '}
                {activeTicket.customerDataAccessGranted
                  ? 'Granted'
                  : 'Blocked by default (metadata-only support triage)'}
              </div>

              {activeTicket.resolutionNote ? (
                <div className="rounded-xl bg-success-soft/40 p-3 text-navy">
                  <strong>Resolution Note:</strong> {activeTicket.resolutionNote}
                </div>
              ) : null}

              {canManage ? (
                <div className="space-y-3 border-t border-navy/10 pt-3">
                  <input
                    type="text"
                    aria-label="Ticket resolution or escalation note"
                    placeholder="Optional support note for ticket audit trail..."
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    className="w-full rounded-xl border border-navy/15 bg-frost/75 px-3 py-2 text-navy"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => updateTicketStatus(activeTicket.id, 'In Progress', noteInput)}
                      className="rounded-xl border border-navy/15 bg-surface px-3 py-1.5 font-semibold text-navy hover:bg-powder-soft"
                    >
                      Mark In Progress
                    </button>
                    <button
                      type="button"
                      onClick={() => updateTicketStatus(activeTicket.id, 'Escalated', noteInput)}
                      className="rounded-xl border border-coral-deep/30 bg-coral-soft/30 px-3 py-1.5 font-semibold text-coral-ink"
                    >
                      Escalate Ticket
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        updateTicketStatus(
                          activeTicket.id,
                          'Resolved',
                          noteInput.trim() || 'Resolved without tenant PII exposure',
                        );
                        setNoteInput('');
                      }}
                      className="btn-primary text-xs"
                    >
                      Resolve Ticket
                    </button>
                  </div>
                </div>
              ) : null}
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
}
