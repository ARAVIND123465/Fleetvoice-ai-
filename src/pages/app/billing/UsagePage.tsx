import { useMemo } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useUsageMetrics } from '@/hooks/useUsageMetrics';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { ResourceAllowanceTable } from '@/components/billing/usage/ResourceAllowanceTable';
import { UsageKPICard } from '@/components/billing/usage/UsageKPICard';

export default function UsagePage(): JSX.Element {
  const { activeWorkspace, profile, usageSummary, selectedBillingPeriodId, setBillingPeriodId } =
    useUsageMetrics();
  const metricList = useMemo(() => Object.values(usageSummary.metrics), [usageSummary.metrics]);

  return (
    <PageContainer className="max-w-[1440px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Metered Usage`}
        title="Usage & Allowance Management"
        description="Track simulated voice minutes, speech processing, LLM tokens, workflow runs, API calls, and active entity counts under strict idempotent deduplication."
        badgeLabel={`${usageSummary.validEventsCount} Valid Events`}
        badgeTone="powder"
        actions={
          <>
            <Link
              to="/app/billing"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Billing Overview
            </Link>
            <Link to="/app/billing/usage/voice" className="btn-primary text-xs">
              Voice Usage Breakdown
            </Link>
          </>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap gap-2">
          {[
            { label: 'Voice AI Consumption', to: '/app/billing/usage/voice' },
            { label: 'AI Model & Token Consumption', to: '/app/billing/usage/ai' },
            { label: 'Workflow & Integration Usage', to: '/app/billing/usage/workflows' },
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

        <label className="flex items-center gap-2 font-semibold text-navy">
          <span>Billing Period</span>
          <select
            aria-label="Select usage billing period"
            value={selectedBillingPeriodId}
            onChange={(e) => setBillingPeriodId(e.target.value)}
            className="rounded-xl border border-navy/15 bg-surface px-3 py-1.5 font-semibold text-navy"
          >
            <option value="BP-2026-12">Dec 01 – Dec 31, 2026 (Current)</option>
            <option value="BP-2026-11">Nov 01 – Nov 30, 2026 (Historical)</option>
          </select>
        </label>
      </div>

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <UsageKPICard
          metric={usageSummary.metrics.voice_call_minutes}
          currency={profile.currency}
        />
        <UsageKPICard
          metric={usageSummary.metrics.workflow_executions}
          currency={profile.currency}
        />
        <UsageKPICard metric={usageSummary.metrics.llm_input_tokens} currency={profile.currency} />
        <UsageKPICard metric={usageSummary.metrics.active_vehicles} currency={profile.currency} />
      </section>

      <ResourceAllowanceTable metrics={metricList} currency={profile.currency} />
    </PageContainer>
  );
}
