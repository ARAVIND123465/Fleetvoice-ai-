import { useState, type DragEvent } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, FileUp, ShieldAlert, UploadCloud } from 'lucide-react';
import { useForm } from 'react-hook-form';
import {
  ALLOWED_UPLOAD_EXTENSIONS,
  documentUploadSchema,
  SOURCE_TYPES,
  validateMockSelectedFile,
  type DocumentUploadValues,
} from '@/schemas/document.schema';
import { KNOWLEDGE_CATEGORIES, SUPPORTED_LANGUAGES } from '@/schemas/knowledgeBase.schema';
import type { KnowledgeBase } from '@/types/knowledgeBase.types';

interface SelectedMockFile {
  name: string;
  sizeBytes: number;
  sizeLabel: string;
}

interface DocumentUploadPanelProps {
  knowledgeBases: ReadonlyArray<KnowledgeBase>;
  existingDocuments: ReadonlyArray<{ id: string; name: string; knowledgeBaseId: string }>;
  onRegisterUpload: (params: { values: DocumentUploadValues; files: SelectedMockFile[] }) => {
    duplicateWarnings: string[];
  };
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function DocumentUploadPanel({
  knowledgeBases,
  existingDocuments,
  onRegisterUpload,
}: DocumentUploadPanelProps): JSX.Element {
  const [selectedFiles, setSelectedFiles] = useState<SelectedMockFile[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [duplicateWarnings, setDuplicateWarnings] = useState<string[]>([]);
  const [isDragging, setIsDragging] = useState(false);

  const {
    register,
    watch,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<DocumentUploadValues>({
    resolver: zodResolver(documentUploadSchema),
    defaultValues: {
      knowledgeBaseId: knowledgeBases[0]?.id ?? '',
      name: '',
      sourceType: 'PDF Document',
      category: knowledgeBases[0]?.category ?? 'Vehicle Breakdown Recovery',
      language: 'English',
      description: '',
      corridorTag: 'NH-44 South',
      requiresReviewBeforePublish: true,
      simulateProcessingFailure: false,
      manualTextEntry: '',
      websitePreviewUrl: '',
    },
  });

  const targetKbId = watch('knowledgeBaseId');
  const sourceType = watch('sourceType');

  const ingestFileList = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setFileError(null);
    const validFiles: SelectedMockFile[] = [];
    const dupes: string[] = [];

    for (let i = 0; i < fileList.length; i += 1) {
      const f = fileList[i];
      const check = validateMockSelectedFile({ name: f.name, size: f.size });
      if (!check.ok) {
        setFileError(check.error);
        continue;
      }
      const match = existingDocuments.find(
        (d) => d.knowledgeBaseId === targetKbId && d.name.toLowerCase() === f.name.toLowerCase(),
      );
      if (match) {
        dupes.push(`Duplicate filename warning: "${f.name}" already exists (${match.id}).`);
      }
      validFiles.push({
        name: f.name,
        sizeBytes: f.size,
        sizeLabel: `${formatBytes(f.size)} (Simulated Memory)`,
      });
    }

    if (validFiles.length > 0) {
      setSelectedFiles(validFiles);
      if (!watch('name')) {
        setValue('name', validFiles[0].name, { shouldValidate: true });
      }
    }
    setDuplicateWarnings(dupes);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    ingestFileList(event.dataTransfer.files);
  };

  const onSubmit = (values: DocumentUploadValues) => {
    setFileError(null);
    const payloadFiles: SelectedMockFile[] =
      selectedFiles.length > 0
        ? selectedFiles
        : [
            {
              name: values.name,
              sizeBytes: Math.max(1024, (values.manualTextEntry?.length ?? 512) * 2),
              sizeLabel: '18 KB (Simulated Entry)',
            },
          ];

    const res = onRegisterUpload({
      values,
      files: payloadFiles,
    });
    if (res.duplicateWarnings.length > 0) {
      setDuplicateWarnings(res.duplicateWarnings);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="fv-card space-y-5 p-6 text-xs">
      <div
        role="note"
        className="flex items-start gap-2.5 rounded-2xl border border-coral-deep/35 bg-coral-soft/50 p-3.5 text-coral-ink"
      >
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-coral-deep" aria-hidden="true" />
        <div>
          <strong className="block font-bold">
            Confidentiality &amp; Frontend Simulation Notice
          </strong>
          <span>
            Do not upload confidential company documents. Selected files remain in temporary browser
            memory only — nothing is uploaded to cloud storage or external servers.
          </span>
        </div>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-6 text-center transition-colors ${
          isDragging
            ? 'border-coral bg-coral-soft/30'
            : 'border-navy/20 bg-frost/70 hover:border-powder-deep'
        }`}
      >
        <UploadCloud className="h-8 w-8 text-navy" aria-hidden="true" />
        <strong className="font-display text-base font-semibold text-navy">
          Drag and drop SOPs or select demonstration files
        </strong>
        <p className="text-[11px] text-navy-muted">
          Allowed extensions: {ALLOWED_UPLOAD_EXTENSIONS.join(', ')} · Max 10 MB per file ·
          Multi-file supported
        </p>
        <label className="mt-1 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-navy px-4 py-2 font-semibold text-frost hover:bg-navy-mid">
          <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
          Choose Files (Memory Only)
          <input
            type="file"
            multiple
            accept={ALLOWED_UPLOAD_EXTENSIONS.join(',')}
            aria-label="Select files for simulated knowledge upload"
            onChange={(e) => ingestFileList(e.target.files)}
            className="sr-only"
          />
        </label>
        {selectedFiles.length > 0 ? (
          <ul className="mt-2 flex flex-wrap justify-center gap-1.5">
            {selectedFiles.map((f) => (
              <li
                key={f.name}
                className="rounded-lg border border-navy/15 bg-surface px-2.5 py-1 font-mono text-[11px] text-navy"
              >
                {f.name} · {f.sizeLabel}
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      {fileError ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-coral-deep/40 bg-coral-soft/60 px-3 py-2 font-semibold text-coral-ink"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 text-coral-deep" aria-hidden="true" />
          {fileError}
        </div>
      ) : null}

      {duplicateWarnings.length > 0 ? (
        <div
          role="status"
          className="rounded-xl border border-coral-deep/35 bg-coral-soft/45 px-3 py-2 text-[11px] font-semibold text-coral-ink"
        >
          {duplicateWarnings.map((w) => (
            <p key={w}>{w}</p>
          ))}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <label className="space-y-1 font-semibold text-navy">
          <span>Target Knowledge Base</span>
          <select
            {...register('knowledgeBaseId')}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          >
            {knowledgeBases.map((kb) => (
              <option key={kb.id} value={kb.id}>
                {kb.name} ({kb.id})
              </option>
            ))}
          </select>
          {errors.knowledgeBaseId ? (
            <span className="block text-[11px] text-coral-deep">
              {errors.knowledgeBaseId.message}
            </span>
          ) : null}
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Source Type</span>
          <select
            {...register('sourceType')}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          >
            {SOURCE_TYPES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Document Name</span>
          <input
            type="text"
            placeholder="e.g., Salem Breakdown Protocol v3.pdf"
            {...register('name')}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          />
          {errors.name ? (
            <span className="block text-[11px] text-coral-deep">{errors.name.message}</span>
          ) : null}
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Document Category</span>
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
            {...register('language')}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          >
            {SUPPORTED_LANGUAGES.map((lang) => (
              <option key={lang} value={lang}>
                {lang}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Operational Corridor / Depot Tag</span>
          <input
            type="text"
            {...register('corridorTag')}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          />
        </label>

        <label className="space-y-1 font-semibold text-navy md:col-span-2">
          <span>Operational Summary &amp; Reviewer Notes</span>
          <textarea
            rows={2}
            placeholder="Summarize scope so human reviewers can verify before publishing..."
            {...register('description')}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          />
          {errors.description ? (
            <span className="block text-[11px] text-coral-deep">{errors.description.message}</span>
          ) : null}
        </label>

        {sourceType === 'Website URL Preview' ? (
          <label className="space-y-1 font-semibold text-navy md:col-span-2">
            <span>Website Reference URL (Preview Configuration Only — Not Crawled)</span>
            <input
              type="url"
              placeholder="https://carrier-ops.example/sop-handbook"
              {...register('websitePreviewUrl')}
              className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
            />
            {errors.websitePreviewUrl ? (
              <span className="block text-[11px] text-coral-deep">
                {errors.websitePreviewUrl.message}
              </span>
            ) : null}
          </label>
        ) : (
          <label className="space-y-1 font-semibold text-navy md:col-span-2">
            <span>
              Optional Demonstration SOP Text (Or leave blank for bundled fixture preview)
            </span>
            <textarea
              rows={3}
              placeholder="Paste sample non-confidential policy text to preview custom chunk splitting..."
              {...register('manualTextEntry')}
              className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 font-mono text-[11px] text-navy"
            />
          </label>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-xl border border-navy/10 bg-frost/60 p-3.5 sm:grid-cols-2">
        <label className="flex items-start gap-2 font-semibold text-navy">
          <input
            type="checkbox"
            {...register('requiresReviewBeforePublish')}
            className="mt-0.5 h-4 w-4 accent-coral"
          />
          <span>
            Require Human Publication Review (Enforced)
            <span className="mt-0.5 block font-normal text-navy-muted">
              Processed documents enter Draft and wait for manual reviewer sign-off.
            </span>
          </span>
        </label>

        <label className="flex items-start gap-2 font-semibold text-navy">
          <input
            type="checkbox"
            {...register('simulateProcessingFailure')}
            className="mt-0.5 h-4 w-4 accent-coral"
          />
          <span>
            Simulate Stage 2 Extraction Failure (Demo Recovery Test)
            <span className="mt-0.5 block font-normal text-navy-muted">
              Halts pipeline at Text Extraction to test diagnostics and stage retry.
            </span>
          </span>
        </label>
      </div>

      <div className="flex justify-end">
        <button type="submit" className="btn-primary text-xs">
          Start Simulated Processing Pipeline
        </button>
      </div>
    </form>
  );
}
