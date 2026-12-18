import { useMemo, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useUsageMetrics } from '@/hooks/useUsageMetrics';
import type { AIModelProviderPref } from '@/types/usage.types';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { FeatureEntitlementGuard } from '@/components/billing/entitlements/FeatureEntitlementGuard';

const PROVIDERS: ReadonlyArray<'All' | AIModelProviderPref> = [
  'All',
  'OpenAI',
  'Google Gemini',
  'Anthropic',
  'Groq',
  'Local model',
  'Custom provider',
];

export default function AIUsagePage(): JSX.Element {
  const { activeWorkspace, workspaceEvents, usageSummary } = useUsageMetrics();
  const [providerFilter, setProviderFilter] = useState<'All' | AIModelProviderPref>('All');

  const aiEvents = useMemo(
    () =>
      workspaceEvents.filter(
        (ev) =>
          (ev.resourceType === 'llm_input_tokens' ||
            ev.resourceType === 'llm_output_tokens' ||
            ev.resourceType === 'embedding_requests' ||
            ev.resourceType === 'knowledge_retrieval_requests') &&
          (providerFilter === 'All' || ev.providerPreference === providerFilter),
      ),
    [workspaceEvents, providerFilter],
  );

  return (
    <PageContainer className="max-w-[1440px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Token & Retrieval Metering`}
        title="AI Model & Knowledge Retrieval Usage"
        description="Illustrative LLM input/output tokens, embedding counts, and RAG queries across preferred providers. Never claims live provider invoices."
        badgeLabel="Fictional Provider Consumption"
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

      <section className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
        {[
          {
            label: 'LLM Input Tokens',
            val: usageSummary.metrics.llm_input_tokens.consumedQuantity.toLocaleString(),
          },
          {
            label: 'LLM Output Tokens',
            val: usageSummary.metrics.llm_output_tokens.consumedQuantity.toLocaleString(),
          },
          {
            label: 'Embedding Requests',
            val: usageSummary.metrics.embedding_requests.consumedQuantity.toLocaleString(),
          },
          {
            label: 'Knowledge Retrievals',
            val: usageSummary.metrics.knowledge_retrieval_requests.consumedQuantity.toLocaleString(),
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

      <FeatureEntitlementGuard feature="knowledgeBaseRag">
        <div className="fv-card flex flex-wrap items-center justify-between gap-2 p-4 text-xs">
          <strong className="text-navy">Filter by Model Provider Preference</strong>
          <div className="flex flex-wrap gap-1.5">
            {PROVIDERS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setProviderFilter(p)}
                className={`rounded-xl px-3 py-1.5 font-semibold ${
                  providerFilter === p
                    ? 'bg-navy text-frost'
                    : 'border border-navy/15 bg-surface text-navy hover:bg-powder-soft'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <div className="fv-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-navy/10 bg-frost/75 text-[11px] uppercase tracking-wider text-navy-muted">
                  <th className="px-4 py-2.5 font-semibold">Event ID</th>
                  <th className="px-4 py-2.5 font-semibold">Resource Meter</th>
                  <th className="px-4 py-2.5 font-semibold">Provider Preference</th>
                  <th className="px-4 py-2.5 font-semibold">Linked Agent / Workflow</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Quantity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy/10">
                {aiEvents.map((ev) => (
                  <tr key={ev.id} className="hover:bg-frost/50">
                    <td className="px-4 py-2.5 font-mono font-semibold text-navy">{ev.id}</td>
                    <td className="px-4 py-2.5 text-navy">{ev.resourceType}</td>
                    <td className="px-4 py-2.5 text-navy">
                      {ev.providerPreference ?? 'Unspecified'}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-navy-muted">
                      {ev.relatedAgentId ?? ev.relatedWorkflowId ?? 'Workspace Level'}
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
      </FeatureEntitlementGuard>
    </PageContainer>
  );
}
