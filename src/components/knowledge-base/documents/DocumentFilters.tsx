import { KNOWLEDGE_CATEGORIES, SUPPORTED_LANGUAGES } from '@/schemas/knowledgeBase.schema';
import type { DocumentProcessingStatus, DocumentPublicationStatus } from '@/types/document.types';
import type { KnowledgeCategory } from '@/types/knowledgeBase.types';
import type { VoiceLanguage } from '@/types/onboarding.types';

export interface DocumentFilterState {
  search: string;
  category: 'All' | KnowledgeCategory;
  language: 'All' | VoiceLanguage;
  processingStatus: 'All' | DocumentProcessingStatus;
  publicationStatus: 'All' | DocumentPublicationStatus;
}

interface DocumentFiltersProps {
  value: DocumentFilterState;
  onChange: (next: DocumentFilterState) => void;
}

const PROCESSING_OPTIONS: ReadonlyArray<'All' | DocumentProcessingStatus> = [
  'All',
  'Pending',
  'Extracting',
  'Chunking',
  'Embedding',
  'Indexing',
  'Ready',
  'Failed',
];

const PUBLICATION_OPTIONS: ReadonlyArray<'All' | DocumentPublicationStatus> = [
  'All',
  'Draft',
  'Awaiting review',
  'Changes requested',
  'Approved',
  'Published',
  'Superseded',
  'Archived',
];

export function DocumentFilters({ value, onChange }: DocumentFiltersProps): JSX.Element {
  return (
    <div className="fv-card grid grid-cols-1 gap-3 p-4 text-xs sm:grid-cols-2 lg:grid-cols-5">
      <input
        type="search"
        aria-label="Search documents"
        value={value.search}
        onChange={(e) => onChange({ ...value, search: e.target.value })}
        placeholder="Search document title, tag, uploader..."
        className="rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
      />

      <select
        aria-label="Filter documents by category"
        value={value.category}
        onChange={(e) =>
          onChange({ ...value, category: e.target.value as 'All' | KnowledgeCategory })
        }
        className="rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 font-semibold text-navy"
      >
        <option value="All">All Categories</option>
        {KNOWLEDGE_CATEGORIES.map((cat) => (
          <option key={cat} value={cat}>
            {cat}
          </option>
        ))}
      </select>

      <select
        aria-label="Filter documents by language"
        value={value.language}
        onChange={(e) => onChange({ ...value, language: e.target.value as 'All' | VoiceLanguage })}
        className="rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 font-semibold text-navy"
      >
        <option value="All">All Languages</option>
        {SUPPORTED_LANGUAGES.map((lang) => (
          <option key={lang} value={lang}>
            {lang}
          </option>
        ))}
      </select>

      <select
        aria-label="Filter documents by processing status"
        value={value.processingStatus}
        onChange={(e) =>
          onChange({
            ...value,
            processingStatus: e.target.value as 'All' | DocumentProcessingStatus,
          })
        }
        className="rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 font-semibold text-navy"
      >
        {PROCESSING_OPTIONS.map((st) => (
          <option key={st} value={st}>
            Processing: {st}
          </option>
        ))}
      </select>

      <select
        aria-label="Filter documents by publication status"
        value={value.publicationStatus}
        onChange={(e) =>
          onChange({
            ...value,
            publicationStatus: e.target.value as 'All' | DocumentPublicationStatus,
          })
        }
        className="rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 font-semibold text-navy"
      >
        {PUBLICATION_OPTIONS.map((st) => (
          <option key={st} value={st}>
            Policy Status: {st}
          </option>
        ))}
      </select>
    </div>
  );
}
