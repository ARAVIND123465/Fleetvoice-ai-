import { useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Copy, Plus } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { faqEntrySchema, type FAQEntryValues } from '@/schemas/document.schema';
import { KNOWLEDGE_CATEGORIES, SUPPORTED_LANGUAGES } from '@/schemas/knowledgeBase.schema';
import type { FAQEntry, KnowledgeBase } from '@/types/knowledgeBase.types';
import type { VoiceLanguage } from '@/types/onboarding.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface FAQEditorProps {
  faqs: ReadonlyArray<FAQEntry>;
  knowledgeBases: ReadonlyArray<KnowledgeBase>;
  onCreateFaq: (values: FAQEntryValues) => void;
  onDuplicateFaq: (faqId: string) => void;
  onTransitionStatus: (faqId: string, status: FAQEntry['publicationStatus']) => void;
}

export function FAQEditor({
  faqs,
  knowledgeBases,
  onCreateFaq,
  onDuplicateFaq,
  onTransitionStatus,
}: FAQEditorProps): JSX.Element {
  const [search, setSearch] = useState('');
  const [langFilter, setLangFilter] = useState<'All' | VoiceLanguage>('All');
  const [showCreateForm, setShowCreateForm] = useState(false);

  const {
    register,
    reset,
    handleSubmit,
    formState: { errors },
  } = useForm<FAQEntryValues>({
    resolver: zodResolver(faqEntrySchema),
    defaultValues: {
      knowledgeBaseId: knowledgeBases[0]?.id ?? '',
      question: '',
      approvedAnswer: '',
      category: 'Fleet Operations SOPs',
      language: 'English',
      alternativeVariationsText: '',
      relatedDocumentId: null,
    },
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return faqs.filter((f) => {
      if (langFilter !== 'All' && f.language !== langFilter) return false;
      if (!q) return true;
      return (
        f.question.toLowerCase().includes(q) ||
        f.approvedAnswer.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q)
      );
    });
  }, [faqs, search, langFilter]);

  const handleCreate = (vals: FAQEntryValues) => {
    onCreateFaq(vals);
    reset();
    setShowCreateForm(false);
  };

  return (
    <div className="space-y-4 text-xs">
      <div className="fv-card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-1 flex-wrap gap-2">
          <input
            type="search"
            aria-label="Search multilingual FAQs"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search FAQ question or approved answer..."
            className="min-w-[200px] flex-1 rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          />
          <select
            aria-label="Filter FAQs by language"
            value={langFilter}
            onChange={(e) => setLangFilter(e.target.value as 'All' | VoiceLanguage)}
            className="rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 font-semibold text-navy"
          >
            <option value="All">All Languages</option>
            {SUPPORTED_LANGUAGES.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateForm((p) => !p)}
          className="btn-primary inline-flex items-center gap-1.5 text-xs"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add FAQ Draft
        </button>
      </div>

      {showCreateForm ? (
        <form onSubmit={handleSubmit(handleCreate)} className="fv-card space-y-3 p-5">
          <strong className="font-display text-base font-semibold text-navy">
            New Operational FAQ Entry (Multilingual Demonstration Fixture)
          </strong>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <label className="space-y-1 font-semibold text-navy">
              <span>Knowledge Base</span>
              <select
                {...register('knowledgeBaseId')}
                className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
              >
                {knowledgeBases.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 font-semibold text-navy">
              <span>Category</span>
              <select
                {...register('category')}
                className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
              >
                {KNOWLEDGE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 font-semibold text-navy">
              <span>Language</span>
              <select
                {...register('language')}
                className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="block space-y-1 font-semibold text-navy">
            <span>Question</span>
            <input
              type="text"
              {...register('question')}
              className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
            />
            {errors.question ? (
              <span className="text-[11px] text-coral-deep">{errors.question.message}</span>
            ) : null}
          </label>
          <label className="block space-y-1 font-semibold text-navy">
            <span>Approved Policy Answer (Manual Entry)</span>
            <textarea
              rows={2}
              {...register('approvedAnswer')}
              className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
            />
            {errors.approvedAnswer ? (
              <span className="text-[11px] text-coral-deep">{errors.approvedAnswer.message}</span>
            ) : null}
          </label>
          <label className="block space-y-1 font-semibold text-navy">
            <span>Alternative Phrasings (Comma separated)</span>
            <input
              type="text"
              {...register('alternativeVariationsText')}
              className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
            />
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="rounded-xl border border-navy/15 px-3 py-1.5 font-semibold text-navy"
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary text-xs">
              Save FAQ Draft
            </button>
          </div>
        </form>
      ) : null}

      <div className="space-y-3">
        {filtered.map((faq) => (
          <article key={faq.id} className="fv-card space-y-2 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge tone="powder">{faq.language}</StatusBadge>
                <StatusBadge
                  tone={
                    faq.publicationStatus === 'Published'
                      ? 'success'
                      : faq.publicationStatus === 'Archived'
                        ? 'coral'
                        : 'powder'
                  }
                >
                  {faq.publicationStatus}
                </StatusBadge>
                <span className="text-[11px] text-navy-muted">
                  {faq.category} · Reviewed {faq.lastReviewedDate}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {faq.publicationStatus === 'Draft' ? (
                  <button
                    type="button"
                    onClick={() => onTransitionStatus(faq.id, 'Awaiting review')}
                    className="rounded-lg border border-navy/15 bg-frost px-2.5 py-1 text-[11px] font-semibold text-navy hover:bg-powder-soft"
                  >
                    Submit Review
                  </button>
                ) : null}
                {faq.publicationStatus === 'Awaiting review' ? (
                  <button
                    type="button"
                    onClick={() => onTransitionStatus(faq.id, 'Published')}
                    className="rounded-lg bg-navy px-2.5 py-1 text-[11px] font-semibold text-frost hover:bg-navy-mid"
                  >
                    Publish FAQ
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => onDuplicateFaq(faq.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-navy/15 bg-surface px-2.5 py-1 text-[11px] font-semibold text-navy hover:bg-powder-soft"
                >
                  <Copy className="h-3 w-3" aria-hidden="true" />
                  Duplicate
                </button>
                {faq.publicationStatus !== 'Archived' ? (
                  <button
                    type="button"
                    onClick={() => onTransitionStatus(faq.id, 'Archived')}
                    className="rounded-lg border border-coral-deep/25 bg-coral-soft/40 px-2.5 py-1 text-[11px] font-semibold text-coral-ink"
                  >
                    Archive
                  </button>
                ) : null}
              </div>
            </div>

            <strong className="block font-display text-base font-semibold text-navy">
              {faq.question}
            </strong>
            <p className="rounded-xl border border-navy/10 bg-frost/65 p-3 text-navy">
              {faq.approvedAnswer}
            </p>
          </article>
        ))}
      </div>
    </div>
  );
}
