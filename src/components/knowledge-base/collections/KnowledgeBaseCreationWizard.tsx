import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { KNOWLEDGE_SOURCE_CARDS } from '@/data/knowledgeBases.mock';
import {
  createKnowledgeBaseSchema,
  KNOWLEDGE_CATEGORIES,
  SUPPORTED_LANGUAGES,
  type CreateKnowledgeBaseValues,
} from '@/schemas/knowledgeBase.schema';
import type { VoiceLanguage } from '@/types/onboarding.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

const STEPS = [
  'Basic Information',
  'Knowledge Category',
  'Source Configuration',
  'Retrieval Preferences',
  'Agent Connections',
  'Review and Create',
] as const;

interface KnowledgeBaseCreationWizardProps {
  defaultOwner: string;
  availableAgents: ReadonlyArray<{ id: string; name: string; status: string }>;
  onCreateCollection: (values: CreateKnowledgeBaseValues) => void;
}

export function KnowledgeBaseCreationWizard({
  defaultOwner,
  availableAgents,
  onCreateCollection,
}: KnowledgeBaseCreationWizardProps): JSX.Element {
  const [step, setStep] = useState(0);

  const {
    register,
    watch,
    setValue,
    trigger,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateKnowledgeBaseValues>({
    resolver: zodResolver(createKnowledgeBaseSchema),
    defaultValues: {
      name: '',
      description: '',
      category: 'Fleet Operations SOPs',
      primaryLanguage: 'English',
      supportedLanguages: ['English', 'Tamil'],
      owner: defaultOwner,
      accessPreference: 'Managers & Dispatchers',
      requireDocumentReview: true,
      topK: 4,
      minRelevanceThreshold: 0.35,
      publishedOnly: true,
      requireCitations: true,
      connectedAgentIds: [],
    },
  });

  const watched = watch();

  const toggleLanguage = (lang: VoiceLanguage) => {
    const exists = watched.supportedLanguages.includes(lang);
    const next = exists
      ? watched.supportedLanguages.filter((l) => l !== lang)
      : [...watched.supportedLanguages, lang];
    if (next.length > 0) setValue('supportedLanguages', next);
  };

  const toggleAgent = (agentId: string) => {
    const exists = watched.connectedAgentIds.includes(agentId);
    setValue(
      'connectedAgentIds',
      exists
        ? watched.connectedAgentIds.filter((id) => id !== agentId)
        : [...watched.connectedAgentIds, agentId],
    );
  };

  const handleNext = async () => {
    if (step === 0) {
      const ok = await trigger(['name', 'description', 'owner']);
      if (!ok) return;
    } else if (step === 1) {
      const ok = await trigger(['category', 'primaryLanguage', 'supportedLanguages']);
      if (!ok) return;
    } else if (step === 3) {
      const ok = await trigger(['topK', 'minRelevanceThreshold']);
      if (!ok) return;
    }
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  };

  return (
    <form onSubmit={handleSubmit(onCreateCollection)} className="fv-card space-y-6 p-6 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy/10 pb-4">
        <div>
          <span className="font-mono text-[11px] font-bold uppercase text-coral-deep">
            Step {step + 1} of {STEPS.length}
          </span>
          <h2 className="font-display text-xl font-semibold text-navy">{STEPS[step]}</h2>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {STEPS.map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => idx <= step && setStep(idx)}
              className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                idx === step
                  ? 'bg-navy text-frost'
                  : idx < step
                    ? 'bg-powder-soft text-navy'
                    : 'bg-frost text-navy-muted'
              }`}
            >
              {idx + 1}. {label.split(' ')[0]}
            </button>
          ))}
        </div>
      </div>

      {step === 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <label className="space-y-1 font-semibold text-navy">
            <span>Knowledge Base Name</span>
            <input
              type="text"
              placeholder="e.g., Salem Breakdown Recovery Playbooks"
              {...register('name')}
              className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
            />
            {errors.name ? (
              <span className="block text-[11px] text-coral-deep">{errors.name.message}</span>
            ) : null}
          </label>

          <label className="space-y-1 font-semibold text-navy">
            <span>Knowledge Owner</span>
            <input
              type="text"
              {...register('owner')}
              className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
            />
            {errors.owner ? (
              <span className="block text-[11px] text-coral-deep">{errors.owner.message}</span>
            ) : null}
          </label>

          <label className="space-y-1 font-semibold text-navy md:col-span-2">
            <span>Operational Description</span>
            <textarea
              rows={3}
              placeholder="Describe which SOPs, corridors, and policies belong inside this knowledge base..."
              {...register('description')}
              className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
            />
            {errors.description ? (
              <span className="block text-[11px] text-coral-deep">
                {errors.description.message}
              </span>
            ) : null}
          </label>

          <label className="space-y-1 font-semibold text-navy">
            <span>Access Preference (Simulated RBAC)</span>
            <select
              {...register('accessPreference')}
              className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
            >
              <option value="Workspace Operations Team">Workspace Operations Team</option>
              <option value="Managers & Dispatchers">Managers &amp; Dispatchers</option>
              <option value="Admins Only">Admins Only</option>
            </select>
          </label>

          <label className="flex items-start gap-2 rounded-xl border border-navy/10 bg-frost/60 p-3 font-semibold text-navy">
            <input
              type="checkbox"
              {...register('requireDocumentReview')}
              className="mt-0.5 h-4 w-4 accent-coral"
            />
            <span>
              Require Human Review Before Publication
              <span className="mt-0.5 block font-normal text-navy-muted">
                Ready processing never auto-publishes policies without reviewer approval.
              </span>
            </span>
          </label>
        </div>
      ) : null}

      {step === 1 ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <label className="space-y-1 font-semibold text-navy">
              <span>Knowledge Category</span>
              <select
                {...register('category')}
                className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
              >
                {KNOWLEDGE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 font-semibold text-navy">
              <span>Primary Language</span>
              <select
                {...register('primaryLanguage')}
                className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="space-y-2">
            <strong className="block text-navy">Additional Supported Languages</strong>
            <div className="flex flex-wrap gap-2">
              {SUPPORTED_LANGUAGES.map((lang) => {
                const checked = watched.supportedLanguages.includes(lang);
                return (
                  <label
                    key={lang}
                    className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 font-semibold ${
                      checked
                        ? 'border-navy bg-powder-soft/60 text-navy'
                        : 'border-navy/15 bg-frost text-navy-muted'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleLanguage(lang)}
                      className="accent-coral"
                    />
                    {lang}
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="space-y-3">
          <p className="text-navy-muted">
            Supported frontend simulation source types (Website URLs and document extractions remain
            previews; no external crawling occurs):
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {KNOWLEDGE_SOURCE_CARDS.slice(0, 6).map((card) => (
              <div key={card.type} className="rounded-xl border border-navy/10 bg-frost/65 p-3">
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-navy">{card.type}</strong>
                  <StatusBadge tone="powder">{card.badge}</StatusBadge>
                </div>
                <p className="mt-1 text-[11px] text-navy-muted">{card.description}</p>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {step === 3 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <label className="space-y-1 font-semibold text-navy">
            <span>Top-K Passages (1–12)</span>
            <input
              type="number"
              {...register('topK')}
              className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
            />
          </label>
          <label className="space-y-1 font-semibold text-navy">
            <span>Minimum Relevance Threshold (0.1–0.95)</span>
            <input
              type="number"
              step="0.05"
              {...register('minRelevanceThreshold')}
              className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
            />
          </label>
          <label className="flex items-center gap-2 rounded-xl border border-navy/10 bg-frost/60 p-3 font-semibold text-navy">
            <input
              type="checkbox"
              {...register('publishedOnly')}
              className="h-4 w-4 accent-coral"
            />
            Enforce Published-Only Agent Retrieval
          </label>
          <label className="flex items-center gap-2 rounded-xl border border-navy/10 bg-frost/60 p-3 font-semibold text-navy">
            <input
              type="checkbox"
              {...register('requireCitations')}
              className="h-4 w-4 accent-coral"
            />
            Require Source Citations on Simulated Answers
          </label>
        </div>
      ) : null}

      {step === 4 ? (
        <div className="space-y-3">
          <p className="text-navy-muted">
            Select active workspace Voice Agents authorized to query this Knowledge Base:
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {availableAgents.map((agent) => {
              const selected = watched.connectedAgentIds.includes(agent.id);
              return (
                <label
                  key={agent.id}
                  className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 ${
                    selected ? 'border-navy bg-powder-soft/55' : 'border-navy/15 bg-frost/60'
                  }`}
                >
                  <span className="flex items-center gap-2 font-semibold text-navy">
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => toggleAgent(agent.id)}
                      className="h-4 w-4 accent-coral"
                    />
                    {agent.name}
                  </span>
                  <StatusBadge tone={agent.status === 'Published' ? 'success' : 'powder'}>
                    {agent.status}
                  </StatusBadge>
                </label>
              );
            })}
          </div>
        </div>
      ) : null}

      {step === 5 ? (
        <div className="space-y-3 rounded-2xl border border-navy/15 bg-frost/75 p-4">
          <strong className="inline-flex items-center gap-1.5 font-display text-base font-semibold text-navy">
            <Sparkles className="h-4 w-4 text-coral-deep" aria-hidden="true" />
            Review Simulated Knowledge Base Configuration
          </strong>
          <dl className="grid grid-cols-1 gap-2 text-[11px] sm:grid-cols-2">
            <div>
              <dt className="text-navy-muted">Name</dt>
              <dd className="font-semibold text-navy">{watched.name}</dd>
            </div>
            <div>
              <dt className="text-navy-muted">Category &amp; Owner</dt>
              <dd className="font-semibold text-navy">
                {watched.category} · {watched.owner}
              </dd>
            </div>
            <div>
              <dt className="text-navy-muted">Languages</dt>
              <dd className="font-semibold text-navy">{watched.supportedLanguages.join(', ')}</dd>
            </div>
            <div>
              <dt className="text-navy-muted">Retrieval Guardrails</dt>
              <dd className="font-semibold text-navy">
                Top-{watched.topK} · Published Only: {String(watched.publishedOnly)}
              </dd>
            </div>
          </dl>
        </div>
      ) : null}

      <div className="flex items-center justify-between border-t border-navy/10 pt-4">
        <button
          type="button"
          disabled={step === 0}
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-navy/15 bg-surface px-3 font-semibold text-navy disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          Back
        </button>

        {step < STEPS.length - 1 ? (
          <button
            type="button"
            onClick={handleNext}
            className="btn-primary inline-flex min-h-[36px] items-center gap-1 text-xs"
          >
            Continue
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="submit"
            className="btn-primary inline-flex min-h-[36px] items-center gap-1.5 text-xs"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Create Knowledge Base
          </button>
        )}
      </div>
    </form>
  );
}
