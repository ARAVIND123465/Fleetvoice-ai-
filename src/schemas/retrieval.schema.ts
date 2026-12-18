import { z } from 'zod';
import { KNOWLEDGE_CATEGORIES, SUPPORTED_LANGUAGES } from './knowledgeBase.schema';

export const retrievalQuerySchema = z.object({
  question: z
    .string()
    .trim()
    .min(3, 'Enter at least 3 characters to run a simulated retrieval test.')
    .max(300, 'Keep test queries under 300 characters.'),
  knowledgeBaseId: z.string().min(1),
  agentId: z.string().min(1),
  language: z.enum(['All', ...SUPPORTED_LANGUAGES]),
  categoryFilter: z.enum(['All', ...KNOWLEDGE_CATEGORIES]),
  topK: z.coerce.number().int().min(1).max(10),
  minScore: z.coerce.number().min(0.1).max(0.95),
  searchStrategy: z.enum([
    'Keyword search',
    'Vector similarity preview',
    'Hybrid search preview',
    'Reranking preview',
  ]),
  publishedOnly: z.boolean(),
  requireCitations: z.boolean(),
});

export type RetrievalQueryValues = z.infer<typeof retrievalQuerySchema>;
