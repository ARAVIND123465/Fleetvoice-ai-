import { useMemo } from 'react';
import {
  Activity,
  AlertTriangle,
  Bot,
  CheckCircle2,
  Download,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Users,
  Workflow,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuditLogs } from '@/hooks/useAuditLogs';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { PageHeader } from '@/components/shared/PageHeader';
import { AuditOutcomeBadge } from './AuditOutcomeBadge';
import { AuditSeverityBadge } from './AuditSeverityBadge';

export function AuditDashboard(): JSX.Element {
  const reducedMotion = useReducedMotion();
  const { activeWorkspace, workspaceEvents, metrics, canExportAudit } = useAuditLogs();

  const categorySeries = useMemo(() => {
    const counts = new Map<string, number>();
    workspaceEvents.forEach((ev) => {
      counts.set(ev.eventCategory, (counts.get(ev.eventCategory) ?? 0) + 1);
    });
    return Array.from(counts.entries()).map(([category, count]) => ({
      category: category.split(' ')[0],
      count,
    }));
  }, [workspaceEvents]);

  const timeSeries = useMemo(() => {
    const map = new Map<string, number>();
    workspaceEvents.forEach((ev) => {
      const day = ev.eventTimestampIso.slice(5, 10);
      map.set(day, (map.get(day) ?? 0) + 1);
    });
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, volume]) => ({ date, volume }));
  }, [workspaceEvents]);

  const kpiCards = [
    { label: 'Total Audit Events', value: metrics.totalEvents, icon: Activity },
    { label: 'Administrative Actions', value: metrics.adminActions, icon: Users },
    { label: 'Operational Actions', value: metrics.operationalActions, icon: CheckCircle2 },
    { label: 'Voice Agent Actions', value: metrics.voiceAgentActions, icon: Bot },
    { label: 'Workflow Executions', value: metrics.workflowExecutions, icon: Workflow },
    { label: 'Security Events', value: metrics.securityEvents, icon: ShieldAlert },
    { label: 'Failed Operations', value: metrics.failedOperations, icon: AlertTriangle },
    { label: 'Permission Denials', value: metrics.deniedOperations, icon: Lock },
    { label: 'Approval Decisions', value: metrics.approvalDecisions, icon: ShieldCheck },
    { label: 'Events Requiring Review', value: metrics.eventsRequiringReview, icon: ShieldAlert },
  ];

  const securityHighlight = workspaceEvents.filter(
    (e) => e.eventCategory === 'Security' || e.outcome === 'Denied' || e.outcome === 'Failed',
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Governance & Traceability`}
        title="Audit Logs & Operational Governance"
        description="Append-only workspace activity explorer across human administrators, Voice AI agents, workflows, approvals, integrations, and security guardrails."
        badgeLabel="Append-Only Simulation · Redacted"
        badgeTone="powder"
        actions={
          <>
            <Link
              to="/app/audit-logs/security"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <ShieldAlert className="h-3.5 w-3.5 text-coral-deep" aria-hidden="true" />
              Security Monitoring
            </Link>
            <Link
              to="/app/audit-logs/governance"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              Governance Policies
            </Link>
            {canExportAudit ? (
              <Link
                to="/app/audit-logs/exports"
                className="btn-primary inline-flex min-h-[36px] items-center gap-1.5 text-xs"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Export Audit Logs
              </Link>
            ) : null}
          </>
        }
      />

      <div className="flex flex-wrap gap-1.5 text-xs">
        {[
          { label: 'Security Activity', to: '/app/audit-logs/security' },
          { label: 'AI Agent Audits', to: '/app/audit-logs/voice-agents' },
          { label: 'Workflow Audits', to: '/app/audit-logs/workflows' },
          { label: 'Integration & MCP Audits', to: '/app/audit-logs/integrations' },
          { label: 'Approval Decisions', to: '/app/audit-logs/approvals' },
          { label: 'Data Access & Exports', to: '/app/audit-logs/data-access' },
          { label: 'Governance Settings', to: '/app/audit-logs/governance' },
        ].map((sub) => (
          <Link
            key={sub.to}
            to={sub.to}
            className="rounded-xl border border-navy/15 bg-surface px-3 py-1.5 font-semibold text-navy hover:bg-powder-soft"
          >
            {sub.label} →
          </Link>
        ))}
      </div>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {kpiCards.map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="fv-card p-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-navy-muted">{k.label}</span>
                <Icon className="h-4 w-4 text-navy" aria-hidden="true" />
              </div>
              <strong className="mt-1 block font-display text-2xl font-bold text-navy">
                {k.value}
              </strong>
            </div>
          );
        })}
      </section>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <article className="fv-card space-y-2 p-5 text-xs">
          <strong className="block font-display text-base font-semibold text-navy">
            Event Category Distribution (Simulated)
          </strong>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categorySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--fv-line)" />
                <XAxis dataKey="category" tick={{ fontSize: 10, fill: 'var(--fv-navy)' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: 'var(--fv-navy)' }} />
                <Tooltip />
                <Bar
                  dataKey="count"
                  fill="var(--fv-navy)"
                  radius={[6, 6, 0, 0]}
                  isAnimationActive={!reducedMotion}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="fv-card space-y-2 p-5 text-xs">
          <strong className="block font-display text-base font-semibold text-navy">
            Activity Volume Over Time (Simulated)
          </strong>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--fv-line)" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'var(--fv-navy)' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: 'var(--fv-navy)' }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="volume"
                  stroke="var(--fv-coral)"
                  fill="var(--fv-powder)"
                  isAnimationActive={!reducedMotion}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </article>
      </section>

      <section className="fv-card space-y-3 p-5 text-xs">
        <div className="flex items-center justify-between border-b border-navy/10 pb-2">
          <strong className="font-display text-base font-semibold text-navy">
            High-Priority Security &amp; Failure Highlights ({securityHighlight.length})
          </strong>
          <Link
            to="/app/audit-logs/security"
            className="font-semibold text-coral-deep hover:underline"
          >
            Review Security Events →
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {securityHighlight.slice(0, 4).map((ev) => (
            <Link
              key={ev.id}
              to={`/app/audit-logs/${ev.id}`}
              className="flex items-center justify-between rounded-xl border border-navy/10 bg-frost/60 p-3 hover:border-coral-deep/40"
            >
              <div>
                <strong className="block text-navy">{ev.actionType}</strong>
                <span className="text-[11px] text-navy-muted">
                  {ev.actorDisplayName} · {ev.updatedValueSummary}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <AuditOutcomeBadge outcome={ev.outcome} />
                <AuditSeverityBadge severity={ev.severity} />
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
