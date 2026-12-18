import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { KNOWLEDGE_CATEGORIES } from '@/schemas/knowledgeBase.schema';
import { deriveKnowledgeAnalytics } from '@/services/mockKnowledgeBase.service';
import type { DocumentChunk, KnowledgeDocument } from '@/types/document.types';
import type { KnowledgeBase, KnowledgeCategory } from '@/types/knowledgeBase.types';
import type { RetrievalResult } from '@/types/retrieval.types';

const CHART_COLORS = [
  'var(--fv-navy)',
  'var(--fv-success)',
  'var(--fv-coral)',
  'var(--fv-powder-deep)',
  'var(--fv-navy-mid)',
] as const;

const TOOLTIP_STYLE = {
  backgroundColor: 'var(--fv-surface)',
  border: '1px solid var(--fv-line)',
  borderRadius: '12px',
  color: 'var(--fv-navy)',
  fontSize: '12px',
};

interface KnowledgeAnalyticsPanelProps {
  knowledgeBases: ReadonlyArray<KnowledgeBase>;
  documents: ReadonlyArray<KnowledgeDocument>;
  chunks: ReadonlyArray<DocumentChunk>;
  retrievalHistory: ReadonlyArray<RetrievalResult>;
  agents: ReadonlyArray<{ id: string; name: string }>;
}

export default function KnowledgeAnalyticsPanel({
  knowledgeBases,
  documents,
  chunks,
  retrievalHistory,
  agents,
}: KnowledgeAnalyticsPanelProps): JSX.Element {
  const reducedMotion = useReducedMotion();
  const [kbFilter, setKbFilter] = useState('All');
  const [agentFilter, setAgentFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState<'All' | KnowledgeCategory>('All');

  const analytics = useMemo(
    () =>
      deriveKnowledgeAnalytics({
        knowledgeBases,
        documents,
        chunks,
        retrievalHistory,
        kbFilter,
        agentFilter,
        categoryFilter,
      }),
    [knowledgeBases, documents, chunks, retrievalHistory, kbFilter, agentFilter, categoryFilter],
  );

  return (
    <div className="space-y-6 text-xs">
      <div className="fv-card grid grid-cols-1 gap-3 p-4 md:grid-cols-3">
        <label className="space-y-1 font-semibold text-navy">
          <span>Knowledge Base Filter</span>
          <select
            aria-label="Filter knowledge analytics by collection"
            value={kbFilter}
            onChange={(e) => setKbFilter(e.target.value)}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          >
            <option value="All">All Workspace Collections</option>
            {knowledgeBases.map((kb) => (
              <option key={kb.id} value={kb.id}>
                {kb.name}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Voice Agent Filter</span>
          <select
            aria-label="Filter knowledge analytics by voice agent"
            value={agentFilter}
            onChange={(e) => setAgentFilter(e.target.value)}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          >
            <option value="All">All Voice Agents</option>
            {agents.map((ag) => (
              <option key={ag.id} value={ag.id}>
                {ag.name}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Category Filter</span>
          <select
            aria-label="Filter knowledge analytics by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'All' | KnowledgeCategory)}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          >
            <option value="All">All Operational Categories</option>
            {KNOWLEDGE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="fv-card p-4">
          <span className="font-semibold text-navy-muted">Simulated Queries Run</span>
          <strong className="mt-1 block font-display text-2xl font-semibold text-navy">
            {analytics.totalRetrievals}
          </strong>
        </div>
        <div className="fv-card p-4">
          <span className="font-semibold text-success">Grounded Match Rate (Sim)</span>
          <strong className="mt-1 block font-display text-2xl font-semibold text-navy">
            {analytics.retrievalSuccessRatePct}%
          </strong>
        </div>
        <div className="fv-card p-4">
          <span className="font-semibold text-navy-muted">Insufficient Source Rate</span>
          <strong className="mt-1 block font-display text-2xl font-semibold text-navy">
            {analytics.insufficientRatePct}%
          </strong>
        </div>
        <div className="fv-card p-4">
          <span className="font-semibold text-coral-deep">Security Quarantine Count</span>
          <strong className="mt-1 block font-display text-2xl font-semibold text-navy">
            {analytics.flaggedInjectionCount}
          </strong>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section aria-label="Knowledge base documents and chunk chart" className="fv-card p-5">
          <strong className="font-display text-base font-semibold text-navy">
            Documents &amp; Chunks by Collection (Illustrative)
          </strong>
          <div className="mt-3 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.kbDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--fv-line)" />
                <XAxis dataKey="label" tick={{ fill: 'var(--fv-navy)', fontSize: 11 }} />
                <YAxis tick={{ fill: 'var(--fv-navy)', fontSize: 11 }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar
                  dataKey="value"
                  name="Documents"
                  fill="var(--fv-navy)"
                  isAnimationActive={!reducedMotion}
                />
                <Bar
                  dataKey="secondary"
                  name="Simulated Chunks"
                  fill="var(--fv-powder-deep)"
                  isAnimationActive={!reducedMotion}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section aria-label="Document publication status split chart" className="fv-card p-5">
          <strong className="font-display text-base font-semibold text-navy">
            Published vs Draft Governance Split (Illustrative)
          </strong>
          <div className="mt-3 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={analytics.publicationSplit}
                  dataKey="value"
                  nameKey="label"
                  innerRadius={52}
                  outerRadius={88}
                  isAnimationActive={!reducedMotion}
                >
                  {analytics.publicationSplit.map((entry, idx) => (
                    <Cell key={entry.label} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={TOOLTIP_STYLE} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section aria-label="Simulated retrieval volume trend chart" className="fv-card p-5">
          <strong className="font-display text-base font-semibold text-navy">
            Simulated Retrieval Volume vs Unmatched Queries
          </strong>
          <div className="mt-3 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.retrievalVolumeTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--fv-line)" />
                <XAxis dataKey="label" tick={{ fill: 'var(--fv-navy)', fontSize: 11 }} />
                <YAxis tick={{ fill: 'var(--fv-navy)', fontSize: 11 }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar
                  dataKey="value"
                  name="Simulated Retrievals"
                  fill="var(--fv-success)"
                  isAnimationActive={!reducedMotion}
                />
                <Bar
                  dataKey="secondary"
                  name="Insufficient Knowledge"
                  fill="var(--fv-coral)"
                  isAnimationActive={!reducedMotion}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section aria-label="Document source type breakdown chart" className="fv-card p-5">
          <strong className="font-display text-base font-semibold text-navy">
            Operational Coverage by Category
          </strong>
          <div className="mt-3 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.categoryCoverage}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--fv-line)" />
                <XAxis dataKey="label" tick={{ fill: 'var(--fv-navy)', fontSize: 11 }} />
                <YAxis tick={{ fill: 'var(--fv-navy)', fontSize: 11 }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar
                  dataKey="value"
                  name="Documents"
                  fill="var(--fv-navy-mid)"
                  isAnimationActive={!reducedMotion}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
}
