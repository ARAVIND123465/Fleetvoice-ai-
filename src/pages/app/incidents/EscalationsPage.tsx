import { useMemo, useState } from 'react';
import { ArrowLeft, Sliders } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ESCALATION_REASONS } from '@/data/incidents.mock';
import { useAuthStore } from '@/stores/auth.store';
import { useIncidentsStore } from '@/stores/incidents.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import type { EscalationReason } from '@/types/incident.types';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { EscalationTable } from '@/components/incidents/escalation/EscalationTable';

export default function EscalationsPage(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const actorName = useAuthStore((s) => s.user.fullName);

  const allEscalations = useIncidentsStore((s) => s.escalations);
  const allIncidents = useIncidentsStore((s) => s.incidents);
  const slaPolicies = useIncidentsStore((s) => s.slaPolicies);
  const acknowledgeEscalation = useIncidentsStore((s) => s.acknowledgeEscalation);
  const resolveEscalation = useIncidentsStore((s) => s.resolveEscalation);
  const reassignEscalation = useIncidentsStore((s) => s.reassignEscalation);
  const createEscalation = useIncidentsStore((s) => s.createEscalation);
  const updateSLAPolicy = useIncidentsStore((s) => s.updateSLAPolicy);

  const [reasonFilter, setReasonFilter] = useState<'All' | EscalationReason>('All');
  const [newIncId, setNewIncId] = useState('');
  const [newReason, setNewReason] = useState<EscalationReason>('Critical incident');
  const [newNote, setNewNote] = useState('');
  const [slaNotice, setSlaNotice] = useState<string | null>(null);

  const wsIncidents = useMemo(
    () => allIncidents.filter((i) => i.workspaceId === activeWorkspace.id),
    [allIncidents, activeWorkspace.id],
  );

  const wsEscalations = useMemo(
    () =>
      allEscalations.filter(
        (e) =>
          e.workspaceId === activeWorkspace.id &&
          (reasonFilter === 'All' || e.reason === reasonFilter),
      ),
    [allEscalations, activeWorkspace.id, reasonFilter],
  );

  return (
    <PageContainer className="max-w-[1360px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Management Triage`}
        title="Incident Escalation Queue & SLA Targets"
        description="Manage ownership transfers, tool failures, verification escalations, and configurable demonstration response targets."
        badgeLabel="Demo SLA Configuration"
        badgeTone="coral"
        actions={
          <Link
            to="/app/incidents"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Command Center
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="fv-card space-y-3 p-5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <strong className="inline-flex items-center gap-1.5 font-display text-base font-semibold text-navy">
              <Sliders className="h-4 w-4 text-coral-deep" aria-hidden="true" />
              Demonstration SLA Targets (Non-Contractual)
            </strong>
            {slaNotice ? <span className="font-semibold text-success">{slaNotice}</span> : null}
          </div>
          <div className="space-y-2">
            {slaPolicies.map((pol) => (
              <div
                key={pol.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-navy/10 bg-frost/60 p-2.5"
              >
                <span className="font-bold text-navy">{pol.severity} Severity</span>
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-1 text-[11px] text-navy-muted">
                    Ack (m):
                    <input
                      type="number"
                      min={5}
                      value={pol.acknowledgementTargetMinutes}
                      onChange={(e) => {
                        updateSLAPolicy(
                          pol.id,
                          Number(e.target.value) || 5,
                          pol.resolutionTargetMinutes,
                        );
                        setSlaNotice(`Updated ${pol.severity} SLA target`);
                      }}
                      className="w-16 rounded-lg border border-navy/15 bg-surface px-2 py-1 font-mono text-navy"
                    />
                  </label>
                  <label className="flex items-center gap-1 text-[11px] text-navy-muted">
                    Res (m):
                    <input
                      type="number"
                      min={15}
                      value={pol.resolutionTargetMinutes}
                      onChange={(e) => {
                        updateSLAPolicy(
                          pol.id,
                          pol.acknowledgementTargetMinutes,
                          Number(e.target.value) || 15,
                        );
                        setSlaNotice(`Updated ${pol.severity} SLA target`);
                      }}
                      className="w-16 rounded-lg border border-navy/15 bg-surface px-2 py-1 font-mono text-navy"
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="fv-card space-y-3 p-5 text-xs">
          <strong className="font-display text-base font-semibold text-navy">
            Raise Simulated Escalation
          </strong>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <select
              aria-label="Select incident to escalate"
              value={newIncId || (wsIncidents[0]?.id ?? '')}
              onChange={(e) => setNewIncId(e.target.value)}
              className="rounded-xl border border-navy/15 bg-frost/60 px-3 py-2 font-semibold text-navy"
            >
              {wsIncidents.map((inc) => (
                <option key={inc.id} value={inc.id}>
                  {inc.id} · {inc.title}
                </option>
              ))}
            </select>

            <select
              aria-label="Select escalation reason"
              value={newReason}
              onChange={(e) => setNewReason(e.target.value as EscalationReason)}
              className="rounded-xl border border-navy/15 bg-frost/60 px-3 py-2 font-semibold text-navy"
            >
              {ESCALATION_REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>

            <input
              type="text"
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              placeholder="Reason details for Fleet Manager / Dispatcher..."
              className="rounded-xl border border-navy/15 bg-frost/60 px-3 py-2 text-navy sm:col-span-2"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                const targetInc =
                  wsIncidents.find((i) => i.id === (newIncId || wsIncidents[0]?.id)) ?? null;
                if (!targetInc) return;
                createEscalation(activeWorkspace.id, {
                  incidentId: targetInc.id,
                  incidentTitle: targetInc.title,
                  reason: newReason,
                  ownerName: targetInc.assignedOperator,
                  ownerRole: 'Dispatcher',
                  escalatedToRole: 'Fleet Manager',
                  reviewDeadlineTimestamp: '2026-12-16 15:15 IST',
                  note: newNote.trim() || `Manual simulated escalation by ${actorName}.`,
                });
                setNewNote('');
              }}
              className="btn-primary text-xs"
            >
              Log Escalation
            </button>
          </div>
        </section>
      </div>

      <div className="fv-card flex flex-wrap items-center justify-between gap-2 p-4 text-xs">
        <strong className="text-navy">
          Active &amp; Historical Escalations ({wsEscalations.length})
        </strong>
        <select
          aria-label="Filter escalations by reason"
          value={reasonFilter}
          onChange={(e) => setReasonFilter(e.target.value as 'All' | EscalationReason)}
          className="h-9 rounded-xl border border-navy/15 bg-frost/60 px-3 font-semibold text-navy"
        >
          <option value="All">All Reasons</option>
          {ESCALATION_REASONS.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </div>

      <EscalationTable
        escalations={wsEscalations}
        onAcknowledge={(id) => acknowledgeEscalation(id, actorName)}
        onResolve={(id, note) => resolveEscalation(id, actorName, note)}
        onReassign={reassignEscalation}
      />
    </PageContainer>
  );
}
