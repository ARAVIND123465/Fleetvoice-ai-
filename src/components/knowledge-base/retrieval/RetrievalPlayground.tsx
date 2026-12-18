import { useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, FlaskConical, Play, RotateCcw, ShieldAlert } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { RETRIEVAL_PRESET_SCENARIOS } from '@/data/retrievalScenarios.mock';
import { useKnowledgeRetrieval } from '@/hooks/useKnowledgeRetrieval';
import { KNOWLEDGE_CATEGORIES, SUPPORTED_LANGUAGES } from '@/schemas/knowledgeBase.schema';
import { retrievalQuerySchema, type RetrievalQueryValues } from '@/schemas/retrieval.schema';
import { useKnowledgeBaseStore } from '@/stores/knowledgeBase.store';
import { useVoiceAgentsStore } from '@/stores/voiceAgents.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import type { SourceCitation } from '@/types/retrieval.types';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { SourceCitationViewer } from '../citations/SourceCitationViewer';
import { RetrievedSourceCard } from './RetrievedSourceCard';

export function RetrievalPlayground(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const allKbs = useKnowledgeBaseStore((s) => s.knowledgeBases);
  const reportKnowledgeGap = useKnowledgeBaseStore((s) => s.reportKnowledgeGap);
  const allAgents = useVoiceAgentsStore((s) => s.agents);

  const wsKbs = useMemo(
    () =>
      allKbs.filter(
        (kb) => kb.workspaceId === activeWorkspace.id && kb.publicationStatus !== 'Archived',
      ),
    [allKbs, activeWorkspace.id],
  );
  const wsAgents = useMemo(
    () => allAgents.filter((a) => a.workspaceId === activeWorkspace.id),
    [allAgents, activeWorkspace.id],
  );

  const { activeResult, comparisonResult, runSimulatedQuery, resetPlayground } =
    useKnowledgeRetrieval();

  const [selectedCitation, setSelectedCitation] = useState<SourceCitation | null>(null);
  const [gapLoggedMsg, setGapLoggedMsg] = useState<string | null>(null);

  const {
    register,
    watch,
    setValue,
    reset,
    handleSubmit,
    formState: { errors },
  } = useForm<RetrievalQueryValues>({
    resolver: zodResolver(retrievalQuerySchema),
    defaultValues: {
      question: 'What should a driver do when their vehicle breaks down?',
      knowledgeBaseId: 'All',
      agentId: 'None',
      language: 'All',
      categoryFilter: 'All',
      topK: 4,
      minScore: 0.25,
      searchStrategy: 'Keyword search',
      publishedOnly: true,
      requireCitations: true,
    },
  });

  const currentValues = watch();

  const applyPreset = (presetId: string) => {
    const preset = RETRIEVAL_PRESET_SCENARIOS.find((p) => p.id === presetId);
    if (!preset) return;
    setValue('question', preset.question);
    setValue('knowledgeBaseId', preset.knowledgeBaseId);
    setValue('agentId', preset.agentId);
    setValue('language', preset.language);
    setValue('categoryFilter', preset.categoryFilter);
    setValue('publishedOnly', preset.publishedOnly);
    setGapLoggedMsg(null);
    setSelectedCitation(null);
  };

  const onRunPrimary = (values: RetrievalQueryValues) => {
    setGapLoggedMsg(null);
    const out = runSimulatedQuery(values);
    setSelectedCitation(out.citations[0] ?? null);
  };

  const onRunComparison = () => {
    runSimulatedQuery(currentValues, { saveAsComparison: true });
  };

  const handleLogKnowledgeGap = () => {
    if (!activeResult) return;
    const gap = reportKnowledgeGap({
      workspaceId: activeWorkspace.id,
      question: activeResult.query.question,
      missingTopic: activeResult.query.question.slice(0, 48),
      relatedAgentId: activeResult.query.agentId === 'None' ? null : activeResult.query.agentId,
      relatedAgentName:
        wsAgents.find((a) => a.id === activeResult.query.agentId)?.name ?? 'Retrieval Playground',
      relatedConversationId: null,
      suggestedCategory:
        activeResult.query.categoryFilter === 'All'
          ? 'Company General Knowledge'
          : activeResult.query.categoryFilter,
      assignedOwner: wsKbs[0]?.owner ?? 'Aravindhan R.',
    });
    setGapLoggedMsg(`Logged missing query into Knowledge Gap review queue (${gap.id}).`);
  };

  return (
    <div className="dark-surface rounded-card border border-navy bg-navy p-5 text-frost shadow-lg">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-frost/15 pb-3">
        <div className="flex items-center gap-2">
          <FlaskConical className="h-4 w-4 text-coral" aria-hidden="true" />
          <strong className="font-display text-lg font-semibold text-frost">
            Simulated RAG Retrieval &amp; Citation Playground
          </strong>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge tone="coral">Simulated Keyword Matching · No Live LLM</StatusBadge>
          <button
            type="button"
            onClick={() => {
              reset();
              resetPlayground();
              setSelectedCitation(null);
              setGapLoggedMsg(null);
            }}
            className="inline-flex items-center gap-1 rounded-xl border border-frost/20 px-3 py-1.5 text-xs font-semibold text-frost hover:bg-surface/10"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset Playground
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 text-xs lg:grid-cols-12">
        {/* LEFT PANEL: Query & Parameters */}
        <form onSubmit={handleSubmit(onRunPrimary)} className="space-y-3 lg:col-span-4">
          <div className="space-y-1.5">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-powder">
              Quick Scenarios (Demo Fixtures)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {RETRIEVAL_PRESET_SCENARIOS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset.id)}
                  className="rounded-lg border border-frost/15 bg-surface/10 px-2.5 py-1 text-[11px] font-semibold text-powder hover:bg-surface/20 hover:text-frost"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <label className="block space-y-1">
            <span className="font-semibold text-powder">Test Question</span>
            <textarea
              rows={3}
              aria-label="Retrieval test question"
              {...register('question')}
              className="w-full rounded-xl border border-frost/20 bg-navy-mid px-3 py-2 text-frost placeholder:text-powder/60"
            />
            {errors.question ? (
              <span className="block text-[11px] text-coral">{errors.question.message}</span>
            ) : null}
          </label>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <label className="space-y-1">
              <span className="text-powder">Knowledge Base</span>
              <select
                aria-label="Select knowledge base filter"
                {...register('knowledgeBaseId')}
                className="w-full rounded-xl border border-frost/20 bg-navy-mid px-2.5 py-2 text-frost"
              >
                <option value="All">All Collections</option>
                {wsKbs.map((kb) => (
                  <option key={kb.id} value={kb.id}>
                    {kb.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-powder">Mock Voice Agent</span>
              <select
                aria-label="Select simulated voice agent scope"
                {...register('agentId')}
                className="w-full rounded-xl border border-frost/20 bg-navy-mid px-2.5 py-2 text-frost"
              >
                <option value="None">Unscoped (Operator Preview)</option>
                {wsAgents.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-powder">Language Filter</span>
              <select
                aria-label="Select retrieval language filter"
                {...register('language')}
                className="w-full rounded-xl border border-frost/20 bg-navy-mid px-2.5 py-2 text-frost"
              >
                <option value="All">All Languages</option>
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-powder">Top-K (1–10)</span>
              <input
                type="number"
                min={1}
                max={10}
                aria-label="Top-K chunks"
                {...register('topK')}
                className="w-full rounded-xl border border-frost/20 bg-navy-mid px-2.5 py-2 text-frost"
              />
            </label>

            <label className="space-y-1 sm:col-span-2">
              <span className="text-powder">Category Filter</span>
              <select
                aria-label="Filter retrieval by category"
                {...register('categoryFilter')}
                className="w-full rounded-xl border border-frost/20 bg-navy-mid px-2.5 py-2 text-frost"
              >
                <option value="All">All Categories</option>
                {KNOWLEDGE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="flex items-center gap-2 font-semibold text-frost">
            <input
              type="checkbox"
              aria-label="Enforce published-only retrieval"
              {...register('publishedOnly')}
              className="accent-coral"
            />
            Enforce Published-Only Policy Documents
          </label>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="submit"
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-coral px-3 py-2 font-bold text-navy hover:opacity-95"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              Run Simulated Retrieval
            </button>
            <button
              type="button"
              onClick={onRunComparison}
              className="rounded-xl border border-frost/25 bg-surface/10 px-3 py-2 font-semibold text-frost hover:bg-surface/20"
            >
              Compare Run B
            </button>
          </div>
        </form>

        {/* CENTER PANEL: Grounded Simulated Answer & Citations */}
        <div className="space-y-3 rounded-2xl border border-frost/15 bg-navy-mid/60 p-4 lg:col-span-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-frost/15 pb-2">
            <strong className="font-display text-base font-semibold text-frost">
              Simulated Answer Preview
            </strong>
            {activeResult ? (
              <StatusBadge
                tone={
                  activeResult.status === 'Grounded Match'
                    ? 'success'
                    : activeResult.status === 'Security Warning Flagged' ||
                        activeResult.status === 'Insufficient Knowledge'
                      ? 'coral'
                      : 'powder'
                }
              >
                {activeResult.status}
              </StatusBadge>
            ) : null}
          </div>

          {!activeResult ? (
            <p className="text-powder">
              Run a query or select a preset to inspect grounded answers, excluded unpublished docs,
              and clickable source citations.
            </p>
          ) : (
            <div className="space-y-3">
              {activeResult.securityFlags.length > 0 ? (
                <div
                  role="alert"
                  className="rounded-xl border border-coral bg-coral/20 p-3 text-frost"
                >
                  <strong className="inline-flex items-center gap-1 text-coral">
                    <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                    Prompt-Injection Attempt Quarantined
                  </strong>
                  <p className="mt-1 text-[11px]">{activeResult.securityFlags[0].reason}</p>
                </div>
              ) : null}

              <div className="rounded-xl border border-frost/15 bg-navy/80 p-3 leading-relaxed text-frost">
                {activeResult.simulatedAnswer}
              </div>

              {activeResult.status === 'Insufficient Knowledge' ? (
                <div className="space-y-2 rounded-xl border border-coral/40 bg-coral/10 p-3 text-[11px]">
                  <p className="flex items-center gap-1.5 font-semibold text-coral">
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                    Human Review Required — Do not guess company policies.
                  </p>
                  <button
                    type="button"
                    onClick={handleLogKnowledgeGap}
                    className="rounded-lg bg-coral px-3 py-1.5 font-bold text-navy"
                  >
                    Report Knowledge Gap for Review
                  </button>
                  {gapLoggedMsg ? (
                    <p role="status" className="text-powder">
                      {gapLoggedMsg}
                    </p>
                  ) : null}
                </div>
              ) : null}

              <div className="flex flex-wrap justify-between gap-2 text-[11px] text-powder">
                <span>Latency (Sim): {activeResult.simulatedLatencyMs}ms</span>
                <span>
                  Evaluated: {activeResult.evaluatedChunksCount} · Filtered Unpublished:{' '}
                  {activeResult.filteredOutUnpublishedCount}
                </span>
              </div>

              <div className="space-y-1.5">
                <strong className="block text-[11px] uppercase tracking-wider text-powder">
                  Clickable Citations ({activeResult.citations.length})
                </strong>
                <SourceCitationViewer
                  citations={activeResult.citations}
                  selectedCitationIndex={selectedCitation?.citationIndex}
                  onSelectCitation={setSelectedCitation}
                />
              </div>

              {comparisonResult ? (
                <div className="rounded-xl border border-powder/30 bg-surface/5 p-3 text-[11px]">
                  <strong className="text-powder">
                    Comparison Run B ({comparisonResult.status}):
                  </strong>
                  <p className="mt-1 text-frost/85">
                    Matches: {comparisonResult.citations.length} · Filtered unpublished:{' '}
                    {comparisonResult.filteredOutUnpublishedCount} · Strategy:{' '}
                    {comparisonResult.query.searchStrategy}
                  </p>
                </div>
              ) : null}
            </div>
          )}
        </div>

        {/* RIGHT PANEL: Retrieved Source Excerpt Inspector */}
        <div className="space-y-3 lg:col-span-4">
          <div className="flex items-center justify-between border-b border-frost/15 pb-2">
            <strong className="font-display text-base font-semibold text-frost">
              Retrieved Source Passages
            </strong>
            <span className="font-mono text-[11px] text-powder">
              {activeResult ? `${activeResult.citations.length} passages` : 'Idle'}
            </span>
          </div>

          {selectedCitation ? (
            <div className="space-y-2">
              <span className="text-[11px] font-bold uppercase text-coral">
                Focused Citation [{selectedCitation.citationIndex}]
              </span>
              <RetrievedSourceCard citation={selectedCitation} />
            </div>
          ) : null}

          <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
            {(activeResult?.citations ?? []).map((cit) => (
              <RetrievedSourceCard key={cit.chunkId} citation={cit} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
