import type { KnowledgeCategory, SearchStrategy } from './knowledgeBase.types';
import type { VoiceLanguage } from './onboarding.types';

export interface RetrievalQuery {
  id: string;
  workspaceId: string;
  question: string;
  knowledgeBaseId: string | 'All';
  agentId: string | 'None';
  language: VoiceLanguage | 'All';
  categoryFilter: KnowledgeCategory | 'All';
  topK: number;
  minScore: number;
  searchStrategy: SearchStrategy;
  publishedOnly: boolean;
  requireCitations: boolean;
  requestedAt: string;
}

export interface SourceCitation {
  citationIndex: number;
  chunkId: string;
  documentId: string;
  documentTitle: string;
  documentVersion: string;
  knowledgeBaseId: string;
  sectionReference: string;
  excerpt: string;
  mockScore: number;
  publicationStatus: string;
  isHistoricalReference?: boolean;
  flaggedPromptInjection?: boolean;
}

export interface RetrievalResult {
  requestId: string;
  query: RetrievalQuery;
  status:
    'Grounded Match' | 'Insufficient Knowledge' | 'Security Warning Flagged' | 'Simulated Error';
  simulatedAnswer: string;
  missingKnowledgeMessage?: string;
  securityFlags: Array<{
    documentId: string;
    chunkId: string;
    reason: string;
    matchedPattern: string;
  }>;
  citations: SourceCitation[];
  simulatedLatencyMs: number;
  evaluatedChunksCount: number;
  filteredOutUnpublishedCount: number;
  timestamp: string;
}

export interface RetrievalAnalyticsPoint {
  label: string;
  value: number;
  secondary?: number;
}
