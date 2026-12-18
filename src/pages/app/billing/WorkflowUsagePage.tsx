import { useMemo } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useUsageMetrics } from '@/hooks/useUsageMetrics';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';

export default function WorkflowUsagePage(): JSX.Element {
  const { activeWorkspace, workspaceEvents, usageSummary } = useUsageMetrics();

  const automationEvents = useMemo(
    () =>
      workspaceEvents.filter(
        (ev) =>
          ev.resourceType === 'workflow_executions' ||
          ev.resourceType === 'business_tool_executions' ||
          ev.resourceType === 'api_requests' ||
          ev.resourceType === 'mcp_tool_executions',
      ),
    [workspaceEvents],
  );

  return (
    <PageContainer className="max-w-[1440px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Automation & Connector Metering`}
        title="Workflow & Integration Usage"
        description="Distinguish billable operational executions from non-billable sandbox tests, retries, and failed steps (waived automatically by simulated policy)."
        badgeLabel="Retry & Failure Waivers Applied"
        badgeTone="powder"
        actions={
          <Link
            to="/app/billing/usage"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All Usage Metrics
          </Link>
        }
      />

      <div className="rounded-2xl border border-navy/15 bg-powder-soft/35 p-3.5 text-xs text-navy">
        <strong>Simulated Billing Policy:</strong> Non-billable tests, failed executions, and
        bounded retries (`Retry Waived` / `Failed Waived`) are tracked transparently for operations
        debugging and are NOT billed.
      </div>

      <section className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
        {[
          {
            label: 'Billable Workflow Executions',
            val: usageSummary.metrics.workflow_executions.consumedQuantity.toLocaleString(),
          },
          {
            label: 'Waived Retries / Test Runs',
            val: usageSummary.metrics.workflow_executions.nonBillableTestQuantity.toLocaleString(),
          },
          {
            label: 'Business Tool Calls',
            val: usageSummary.metrics.business_tool_executions.consumedQuantity.toLocaleString(),
          },
          {
            label: 'API + MCP Executions',
            val: (
              usageSummary.metrics.api_requests.consumedQuantity +
              usageSummary.metrics.mcp_tool_executions.consumedQuantity
            ).toLocaleString(),
          },
        ].map((card) => (
          <div key={card.label} className="fv-card p-4">
            <span className="text-[11px] text-navy-muted">{card.label}</span>
            <strong className="mt-1 block font-display text-lg font-bold text-navy">
              {card.val}
            </strong>
          </div>
        ))}
      </section>

      <div className="fv-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-navy/10 bg-frost/75 text-[11px] uppercase tracking-wider text-navy-muted">
                <th className="px-4 py-2.5 font-semibold">Usage Event</th>
                <th className="px-4 py-2.5 font-semibold">Resource Meter</th>
                <th className="px-4 py-2.5 font-semibold">Idempotency Key</th>
                <th className="px-4 py-2.5 font-semibold">Policy Eligibility</th>
                <th className="px-4 py-2.5 text-right font-semibold">Quantity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10">
              {automationEvents.map((ev) => (
                <tr key={ev.id} className="hover:bg-frost/50">
                  <td className="px-4 py-2.5 font-mono font-semibold text-navy">{ev.id}</td>
                  <td className="px-4 py-2.5 text-navy">{ev.resourceType}</td>
                  <td className="px-4 py-2.5 font-mono text-[11px] text-navy-muted">
                    {ev.idempotencyKey}
                  </td>
                  <td className="px-4 py-2.5">
                    <StatusBadge
                      tone={ev.billingEligibility === 'Billable Preview' ? 'powder' : 'success'}
                    >
                      {ev.billingEligibility}
                    </StatusBadge>
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono font-semibold text-navy">
                    {ev.quantity.toLocaleString()} {ev.unit}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </PageContainer>
  );
}
