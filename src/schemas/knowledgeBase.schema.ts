import { z } from 'zod';

export const KNOWLEDGE_CATEGORIES = [
  'Fleet Operations SOPs',
  'Driver Safety Guidelines',
  'Vehicle Breakdown Recovery',
  'Shipment Management Policies',
  'Warehouse Procedures',
  'Customer Support Policies',
  'Delivery Confirmation Procedures',
  'Incident Escalation Policies',
  'Vehicle Maintenance Guidelines',
  'Freight Booking Policies',
  'Company General Knowledge',
] as const;

export const SUPPORTED_LANGUAGES = ['English', 'Tamil', 'Hindi', 'Kannada'] as const;

export const createKnowledgeBaseSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, 'Knowledge base name must be at least 3 characters.')
    .max(80, 'Keep name under 80 characters.'),
  description: z
    .string()
    .trim()
    .min(10, 'Provide an operational description (minimum 10 characters).'),
  category: z.enum(KNOWLEDGE_CATEGORIES),
  primaryLanguage: z.enum(SUPPORTED_LANGUAGES),
  supportedLanguages: z
    .array(z.enum(SUPPORTED_LANGUAGES))
    .min(1, 'Select at least one supported language.'),
  owner: z.string().trim().min(2, 'Assign a mock knowledge owner.'),
  accessPreference: z.enum(['Workspace Operations Team', 'Managers & Dispatchers', 'Admins Only']),
  requireDocumentReview: z.boolean(),
  topK: z.coerce.number().int().min(1).max(12),
  minRelevanceThreshold: z.coerce.number().min(0.1).max(0.95),
  publishedOnly: z.boolean(),
  requireCitations: z.boolean(),
  connectedAgentIds: z.array(z.string()),
});

export type CreateKnowledgeBaseValues = z.infer<typeof createKnowledgeBaseSchema>;

export const chunkingConfigSchema = z
  .object({
    strategy: z.enum([
      'Fixed-size chunking',
      'Recursive text splitting',
      'Section-based chunking',
      'Semantic chunking preview',
    ]),
    chunkSizeChars: z.coerce
      .number()
      .int()
      .min(200, 'Chunk size must be at least 200 characters.')
      .max(2400, 'Keep demo chunks under 2,400 characters.'),
    chunkOverlapChars: z.coerce
      .number()
      .int()
      .min(0, 'Overlap cannot be negative.')
      .max(600, 'Overlap cannot exceed 600 characters.'),
    preserveSectionHeadings: z.boolean(),
    preserveDocumentMetadata: z.boolean(),
    languagePreference: z.enum(SUPPORTED_LANGUAGES),
  })
  .refine((val) => val.chunkOverlapChars < Math.floor(val.chunkSizeChars * 0.5), {
    message: 'Chunk overlap must be less than 50% of chunk size to avoid redundant segments.',
    path: ['chunkOverlapChars'],
  });

export type ChunkingConfigValues = z.infer<typeof chunkingConfigSchema>;
