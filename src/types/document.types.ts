import type { KnowledgeCategory, KnowledgeSourceType } from './knowledgeBase.types';
import type { VoiceLanguage } from './onboarding.types';

export type DocumentProcessingStatus =
  'Pending' | 'Extracting' | 'Chunking' | 'Embedding' | 'Indexing' | 'Ready' | 'Failed';

export type DocumentPublicationStatus =
  | 'Draft'
  | 'Awaiting review'
  | 'Changes requested'
  | 'Approved'
  | 'Published'
  | 'Superseded'
  | 'Archived';

export interface DocumentMetadata {
  author: string;
  department: string;
  corridorTag: string;
  effectiveDate: string;
  reviewCycleDays: number;
  confidentiality: 'Internal Operational Fixture' | 'Public SOP Fixture';
  sourceOriginNote: string;
}

export interface DocumentVersion {
  id: string;
  documentId: string;
  versionNumber: string;
  createdAt: string;
  createdBy: string;
  changeDescription: string;
  reviewStatus: 'Pending review' | 'Changes requested' | 'Approved' | 'Superseded';
  publicationStatus: DocumentPublicationStatus;
  chunkCount: number;
  connectedAgentIds: string[];
  immutable: boolean;
  extractedTextSnapshot: string;
  metadataSnapshot: DocumentMetadata;
}

export interface DocumentChunk {
  id: string;
  workspaceId: string;
  knowledgeBaseId: string;
  documentId: string;
  documentTitle: string;
  documentVersion: string;
  chunkIndex: number;
  sectionReference: string;
  text: string;
  charCount: number;
  estimatedTokenCount: number;
  language: VoiceLanguage;
  metadata: Record<string, string>;
  indexingStatus: 'Indexed (Simulated)' | 'Excluded in Draft' | 'Pending Index' | 'Flagged';
  excludedInDraft: boolean;
  containsInjectionRisk?: boolean;
}

export type ProcessingStageName =
  | 'File validation'
  | 'Text extraction'
  | 'Text normalization'
  | 'Metadata extraction'
  | 'Document chunking'
  | 'Embedding generation'
  | 'Vector indexing'
  | 'Retrieval readiness'
  | 'Publication review';

export type ProcessingStageStatus = 'Pending' | 'Running' | 'Completed' | 'Failed' | 'Skipped';

export interface ProcessingStage {
  stageIndex: number;
  name: ProcessingStageName;
  status: ProcessingStageStatus;
  durationMs: number;
  progressPct: number;
  detailNote: string;
  errorMessage?: string;
}

export interface DocumentProcessingJob {
  id: string;
  workspaceId: string;
  knowledgeBaseId: string;
  documentId: string;
  documentName: string;
  currentStatus: DocumentProcessingStatus;
  overallProgressPct: number;
  simulateFailureStage?: number;
  startedAt: string;
  completedAt: string | null;
  stages: ProcessingStage[];
}

export interface KnowledgeReview {
  id: string;
  documentId: string;
  versionNumber: string;
  reviewerName: string;
  reviewerRole: string;
  decision: 'Submitted' | 'Changes requested' | 'Approved' | 'Published' | 'Archived';
  notes: string;
  timestamp: string;
  scheduledNextReviewDate?: string;
}

export interface KnowledgeDocument {
  id: string;
  workspaceId: string;
  knowledgeBaseId: string;
  name: string;
  sourceType: KnowledgeSourceType;
  category: KnowledgeCategory;
  fileSizeLabel: string;
  fileSizeBytes: number;
  language: VoiceLanguage;
  description: string;
  currentVersionNumber: string;
  processingStatus: DocumentProcessingStatus;
  publicationStatus: DocumentPublicationStatus;
  chunkCount: number;
  uploadedBy: string;
  uploadDate: string;
  lastModifiedDate: string;
  lastReviewDate: string | null;
  nextReviewDate: string;
  requiresReviewBeforePublish: boolean;
  connectedAgentIds: string[];
  extractedText: string;
  previewSummary: string;
  isBundledFixture: boolean;
  hasPromptInjectionFlag?: boolean;
  metadata: DocumentMetadata;
  versions: DocumentVersion[];
  reviews: KnowledgeReview[];
  activityLog: Array<{
    id: string;
    timestamp: string;
    actor: string;
    action: string;
    detail: string;
  }>;
}
