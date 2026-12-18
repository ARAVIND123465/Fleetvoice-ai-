import { z } from 'zod';
import { KNOWLEDGE_CATEGORIES, SUPPORTED_LANGUAGES } from './knowledgeBase.schema';

export const ALLOWED_UPLOAD_EXTENSIONS = ['.pdf', '.docx', '.txt', '.md', '.csv'] as const;
export const MAX_DEMO_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB demonstration cap

export const SOURCE_TYPES = [
  'PDF Document',
  'DOCX Document',
  'TXT File',
  'Markdown File',
  'CSV File',
  'Manual Text Entry',
  'FAQ Collection',
  'Website URL Preview',
  'Internal Policy Document',
  'Standard Operating Procedure',
] as const;

export const documentUploadSchema = z.object({
  knowledgeBaseId: z.string().min(1, 'Select a target Knowledge Base collection.'),
  name: z
    .string()
    .trim()
    .min(3, 'Document title must be at least 3 characters.')
    .max(120, 'Keep document title under 120 characters.'),
  sourceType: z.enum(SOURCE_TYPES),
  category: z.enum(KNOWLEDGE_CATEGORIES),
  language: z.enum(SUPPORTED_LANGUAGES),
  description: z.string().trim().min(8, 'Enter a concise operational summary for reviewers.'),
  corridorTag: z.string().trim().min(2, 'Enter a regional corridor or depot tag.'),
  requiresReviewBeforePublish: z.boolean(),
  simulateProcessingFailure: z.boolean().optional(),
  manualTextEntry: z.string().optional(),
  websitePreviewUrl: z
    .string()
    .trim()
    .optional()
    .refine(
      (v) => !v || v.startsWith('https://') || v.startsWith('http://'),
      'Website preview URL must start with https:// or http:// (not crawled in frontend mode).',
    ),
});

export type DocumentUploadValues = z.infer<typeof documentUploadSchema>;

export const faqEntrySchema = z.object({
  knowledgeBaseId: z.string().min(1, 'Select a knowledge base.'),
  question: z.string().trim().min(6, 'Enter a clear logistics question.'),
  approvedAnswer: z.string().trim().min(10, 'Provide the approved procedural answer.'),
  category: z.enum(KNOWLEDGE_CATEGORIES),
  language: z.enum(SUPPORTED_LANGUAGES),
  alternativeVariationsText: z.string().optional(),
  relatedDocumentId: z.string().nullable().optional(),
});

export type FAQEntryValues = z.infer<typeof faqEntrySchema>;

export function validateMockSelectedFile(file: {
  name: string;
  size: number;
}): { ok: true } | { ok: false; error: string } {
  const lower = file.name.toLowerCase();
  const hasAllowedExt = ALLOWED_UPLOAD_EXTENSIONS.some((ext) => lower.endsWith(ext));
  if (!hasAllowedExt) {
    return {
      ok: false,
      error: `Unsupported file type for "${file.name}". Allowed demo extensions: ${ALLOWED_UPLOAD_EXTENSIONS.join(', ')}.`,
    };
  }
  if (file.size <= 0) {
    return { ok: false, error: `Selected file "${file.name}" is empty.` };
  }
  if (file.size > MAX_DEMO_UPLOAD_BYTES) {
    return {
      ok: false,
      error: `File "${file.name}" exceeds the 10 MB frontend simulation limit.`,
    };
  }
  return { ok: true };
}
