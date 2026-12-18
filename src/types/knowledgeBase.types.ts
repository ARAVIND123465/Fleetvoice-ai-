import type { VoiceLanguage } from './onboarding.types';

export type KnowledgeCategory =
  | 'Fleet Operations SOPs'
  | 'Driver Safety Guidelines'
  | 'Vehicle Breakdown Recovery'
  | 'Shipment Management Policies'
  | 'Warehouse Procedures'
  | 'Customer Support Policies'
  | 'Delivery Confirmation Procedures'
  | 'Incident Escalation Policies'
  | 'Vehicle Maintenance Guidelines'
  | 'Freight Booking Policies'
  | 'Company General Knowledge';

export type KnowledgeSourceType =
  | 'PDF Document'
  | 'DOCX Document'
  | 'TXT File'
  | 'Markdown File'
  | 'CSV File'
  | 'Manual Text Entry'
  | 'FAQ Collection'
  | 'Website URL Preview'
  | 'Internal Policy Document'
  | 'Standard Operating Procedure';

export type KnowledgeCollectionPublicationStatus = 'Draft' | 'Published' | 'Archived';

export type EmbeddingProviderOption =
  'OpenAI' | 'Google Gemini' | 'Hugging Face' | 'Local embedding model' | 'Custom provider';

export type VectorDatabaseOption =
  'PostgreSQL with pgvector' | 'FAISS' | 'Chroma' | 'Pinecone' | 'Qdrant';

export type SimilarityMetricOption =
  'Cosine (Preview)' | 'Dot Product (Preview)' | 'Euclidean L2 (Preview)';

export interface EmbeddingConfiguration {
  provider: EmbeddingProviderOption;
  modelIdentifier: string;
  dimensionPlaceholder: number;
  statusLabel: 'Planned Integration (No Keys Required)';
}

export interface VectorIndexConfiguration {
  vectorDatabase: VectorDatabaseOption;
  indexName: string;
  indexingStrategy: 'HNSW Balanced (Planned)' | 'IVF Flat (Planned)' | 'Exact Scan Preview';
  similarityMetric: SimilarityMetricOption;
  metadataFilteringEnabled: boolean;
}

export type ChunkingStrategy =
  | 'Fixed-size chunking'
  | 'Recursive text splitting'
  | 'Section-based chunking'
  | 'Semantic chunking preview';

export interface ChunkingConfiguration {
  strategy: ChunkingStrategy;
  chunkSizeChars: number;
  chunkOverlapChars: number;
  preserveSectionHeadings: boolean;
  preserveDocumentMetadata: boolean;
  languagePreference: VoiceLanguage;
}

export type SearchStrategy =
  'Keyword search' | 'Vector similarity preview' | 'Hybrid search preview' | 'Reranking preview';

export interface RetrievalConfiguration {
  topK: number;
  minRelevanceThreshold: number;
  maxContextSizeChars: number;
  searchStrategy: SearchStrategy;
  metadataFilters: string[];
  languageFilters: VoiceLanguage[];
  categoryFilters: KnowledgeCategory[];
  publishedOnly: boolean;
  requireCitations: boolean;
  fallbackBehavior:
    | 'Insufficient information human review'
    | 'Escalate to shift dispatcher'
    | 'Return top summary warning';
}

export interface KnowledgeGovernanceConfig {
  workspaceAccessScope: 'Active Workspace Only' | 'Restricted Fleet Group';
  viewerRoles: string[];
  editorRoles: string[];
  reviewerRoles: string[];
  publisherRoles: string[];
  permittedAgentIds: string[];
  permittedCategories: KnowledgeCategory[];
  reviewCycleDays: number;
  autoFlagPromptInjection: boolean;
}

export interface KnowledgeSource {
  id: string;
  knowledgeBaseId: string;
  sourceType: KnowledgeSourceType;
  label: string;
  locationOrNote: string;
  isSimulationPreviewOnly: boolean;
  lastSyncedLabel: string;
}

export interface KnowledgeBase {
  id: string;
  workspaceId: string;
  name: string;
  description: string;
  category: KnowledgeCategory;
  primaryLanguage: VoiceLanguage;
  supportedLanguages: VoiceLanguage[];
  owner: string;
  accessPreference: 'Workspace Operations Team' | 'Managers & Dispatchers' | 'Admins Only';
  requireDocumentReview: boolean;
  publicationStatus: KnowledgeCollectionPublicationStatus;
  sourceTypes: KnowledgeSourceType[];
  linkedLegacySourceIds: string[];
  connectedAgentIds: string[];
  lastUpdated: string;
  chunkingConfig: ChunkingConfiguration;
  embeddingConfig: EmbeddingConfiguration;
  vectorIndexConfig: VectorIndexConfiguration;
  retrievalConfig: RetrievalConfiguration;
  governance: KnowledgeGovernanceConfig;
}

export interface FAQEntry {
  id: string;
  workspaceId: string;
  knowledgeBaseId: string;
  question: string;
  approvedAnswer: string;
  category: KnowledgeCategory;
  language: VoiceLanguage;
  alternativeVariations: string[];
  relatedDocumentId: string | null;
  publicationStatus: 'Draft' | 'Awaiting review' | 'Published' | 'Archived';
  lastReviewedDate: string;
  createdBy: string;
}

export interface KnowledgeGap {
  id: string;
  workspaceId: string;
  question: string;
  missingTopic: string;
  relatedAgentId: string | null;
  relatedAgentName: string;
  relatedConversationId: string | null;
  suggestedCategory: KnowledgeCategory;
  assignedOwner: string;
  status: 'Open' | 'Draft Created' | 'Resolved';
  reportedAt: string;
  linkedDraftDocumentId?: string | null;
  linkedFaqId?: string | null;
}

export interface AgentKnowledgeMapping {
  agentId: string;
  workspaceId: string;
  attachedKnowledgeBaseIds: string[];
  retrievalPriority: number;
  permittedCategories: KnowledgeCategory[];
  preferredLanguage: VoiceLanguage;
  requireCitations: boolean;
  publishedOnly: boolean;
}
