import { create } from 'zustand';
import { INITIAL_DOCUMENT_CHUNKS } from '@/data/documentChunks.mock';
import { INITIAL_KNOWLEDGE_DOCUMENTS } from '@/data/documents.mock';
import { INITIAL_FAQ_ENTRIES } from '@/data/faq.mock';
import {
  DEFAULT_CHUNKING_CONFIG,
  DEFAULT_EMBEDDING_CONFIG,
  DEFAULT_VECTOR_INDEX_CONFIG,
  INITIAL_AGENT_KNOWLEDGE_MAPPINGS,
  INITIAL_KNOWLEDGE_BASES,
  INITIAL_KNOWLEDGE_GAPS,
} from '@/data/knowledgeBases.mock';
import type { CreateKnowledgeBaseValues } from '@/schemas/knowledgeBase.schema';
import type { DocumentUploadValues, FAQEntryValues } from '@/schemas/document.schema';
import {
  buildKnowledgeReviewRecord,
  bumpDocumentVersionString,
  validateDocumentGovernanceTransition,
} from '@/services/knowledgeReview.service';
import {
  detectPromptInjectionPhrases,
  generateSimulatedChunksForDocument,
} from '@/services/mockDocumentProcessing.service';
import type {
  DocumentChunk,
  DocumentProcessingStatus,
  DocumentPublicationStatus,
  DocumentVersion,
  KnowledgeDocument,
} from '@/types/document.types';
import type {
  AgentKnowledgeMapping,
  ChunkingConfiguration,
  EmbeddingConfiguration,
  FAQEntry,
  KnowledgeBase,
  KnowledgeCategory,
  KnowledgeGap,
  RetrievalConfiguration,
  VectorIndexConfiguration,
} from '@/types/knowledgeBase.types';
import type { OrganizationRole } from '@/types/workspace.types';

function cloneKnowledgeBases(): KnowledgeBase[] {
  return INITIAL_KNOWLEDGE_BASES.map((kb) => ({
    ...kb,
    supportedLanguages: [...kb.supportedLanguages],
    sourceTypes: [...kb.sourceTypes],
    linkedLegacySourceIds: [...kb.linkedLegacySourceIds],
    connectedAgentIds: [...kb.connectedAgentIds],
    chunkingConfig: { ...kb.chunkingConfig },
    embeddingConfig: { ...kb.embeddingConfig },
    vectorIndexConfig: { ...kb.vectorIndexConfig },
    retrievalConfig: {
      ...kb.retrievalConfig,
      metadataFilters: [...kb.retrievalConfig.metadataFilters],
      languageFilters: [...kb.retrievalConfig.languageFilters],
      categoryFilters: [...kb.retrievalConfig.categoryFilters],
    },
    governance: {
      ...kb.governance,
      viewerRoles: [...kb.governance.viewerRoles],
      editorRoles: [...kb.governance.editorRoles],
      reviewerRoles: [...kb.governance.reviewerRoles],
      publisherRoles: [...kb.governance.publisherRoles],
      permittedAgentIds: [...kb.governance.permittedAgentIds],
      permittedCategories: [...kb.governance.permittedCategories],
    },
  }));
}

function cloneDocuments(): KnowledgeDocument[] {
  return INITIAL_KNOWLEDGE_DOCUMENTS.map((doc) => ({
    ...doc,
    connectedAgentIds: [...doc.connectedAgentIds],
    metadata: { ...doc.metadata },
    versions: doc.versions.map((v) => ({
      ...v,
      connectedAgentIds: [...v.connectedAgentIds],
      metadataSnapshot: { ...v.metadataSnapshot },
    })),
    reviews: doc.reviews.map((r) => ({ ...r })),
    activityLog: doc.activityLog.map((a) => ({ ...a })),
  }));
}

function cloneChunks(): DocumentChunk[] {
  return INITIAL_DOCUMENT_CHUNKS.map((ch) => ({
    ...ch,
    metadata: { ...ch.metadata },
  }));
}

export interface KnowledgeBaseStoreState {
  knowledgeBases: KnowledgeBase[];
  documents: KnowledgeDocument[];
  chunks: DocumentChunk[];
  faqEntries: FAQEntry[];
  knowledgeGaps: KnowledgeGap[];
  agentMappings: AgentKnowledgeMapping[];

  createKnowledgeBase: (workspaceId: string, values: CreateKnowledgeBaseValues) => KnowledgeBase;
  updateKnowledgeBase: (
    kbId: string,
    patch: Partial<
      Pick<
        KnowledgeBase,
        | 'name'
        | 'description'
        | 'category'
        | 'primaryLanguage'
        | 'supportedLanguages'
        | 'owner'
        | 'accessPreference'
        | 'requireDocumentReview'
        | 'publicationStatus'
      >
    >,
  ) => void;
  duplicateKnowledgeBase: (kbId: string) => KnowledgeBase | null;
  archiveKnowledgeBase: (
    kbId: string,
    activeWorkspaceAgents: ReadonlyArray<{ id: string; name: string; status: string }>,
  ) => { ok: boolean; error?: string };

  updateKbChunkingConfig: (kbId: string, cfg: ChunkingConfiguration) => void;
  updateKbEmbeddingConfig: (
    kbId: string,
    emb: EmbeddingConfiguration,
    vec: VectorIndexConfiguration,
  ) => void;
  updateKbRetrievalConfig: (kbId: string, cfg: RetrievalConfiguration) => void;

  registerUploadedDocumentMetadata: (params: {
    workspaceId: string;
    values: DocumentUploadValues;
    fileSizeBytes: number;
    fileSizeLabel: string;
    uploadedBy: string;
    customExtractedText?: string;
  }) => { document: KnowledgeDocument; duplicateWarning: string | null };

  setDocumentProcessingStatus: (docId: string, status: DocumentProcessingStatus) => void;

  transitionDocumentGovernance: (params: {
    docId: string;
    nextStatus: DocumentPublicationStatus;
    actorName: string;
    actorRole: OrganizationRole;
    notes: string;
    scheduledNextReviewDate?: string;
  }) => { ok: boolean; error?: string };

  restoreDocumentVersionAsDraft: (
    docId: string,
    versionId: string,
    actorName: string,
  ) => { ok: boolean; error?: string };

  toggleChunkExcludedInDraft: (
    chunkId: string,
    actorName: string,
  ) => { createdNewDraft: boolean; newVersion?: string };

  clearDocumentSecurityFlag: (docId: string, actorName: string) => void;

  upsertAgentMapping: (mapping: AgentKnowledgeMapping) => void;

  createFaqEntry: (workspaceId: string, values: FAQEntryValues, actorName: string) => FAQEntry;
  duplicateFaqEntry: (faqId: string, actorName: string) => FAQEntry | null;
  transitionFaqStatus: (faqId: string, status: FAQEntry['publicationStatus']) => void;

  reportKnowledgeGap: (params: {
    workspaceId: string;
    question: string;
    missingTopic: string;
    relatedAgentId: string | null;
    relatedAgentName: string;
    relatedConversationId: string | null;
    suggestedCategory: KnowledgeCategory;
    assignedOwner: string;
  }) => KnowledgeGap;
  updateKnowledgeGapOwner: (gapId: string, owner: string) => void;
  createDraftFromGap: (gapId: string, targetType: 'faq' | 'document', actorName: string) => void;
  linkGapToDocument: (gapId: string, docId: string) => void;
  resolveKnowledgeGap: (gapId: string) => void;

  resetKnowledgeStore: () => void;
}

export const useKnowledgeBaseStore = create<KnowledgeBaseStoreState>((set, get) => ({
  knowledgeBases: cloneKnowledgeBases(),
  documents: cloneDocuments(),
  chunks: cloneChunks(),
  faqEntries: INITIAL_FAQ_ENTRIES.map((f) => ({
    ...f,
    alternativeVariations: [...f.alternativeVariations],
  })),
  knowledgeGaps: INITIAL_KNOWLEDGE_GAPS.map((g) => ({ ...g })),
  agentMappings: INITIAL_AGENT_KNOWLEDGE_MAPPINGS.map((m) => ({
    ...m,
    attachedKnowledgeBaseIds: [...m.attachedKnowledgeBaseIds],
    permittedCategories: [...m.permittedCategories],
  })),

  createKnowledgeBase: (workspaceId, values) => {
    const id = `KB-${Math.floor(400 + Math.random() * 590)}`;
    const created: KnowledgeBase = {
      id,
      workspaceId,
      name: values.name.trim(),
      description: values.description.trim(),
      category: values.category,
      primaryLanguage: values.primaryLanguage,
      supportedLanguages: [...values.supportedLanguages],
      owner: values.owner.trim(),
      accessPreference: values.accessPreference,
      requireDocumentReview: values.requireDocumentReview,
      publicationStatus: 'Draft',
      sourceTypes: ['Standard Operating Procedure', 'PDF Document'],
      linkedLegacySourceIds: [],
      connectedAgentIds: [...values.connectedAgentIds],
      lastUpdated: 'Just now (Simulated)',
      chunkingConfig: {
        ...DEFAULT_CHUNKING_CONFIG,
        languagePreference: values.primaryLanguage,
      },
      embeddingConfig: { ...DEFAULT_EMBEDDING_CONFIG },
      vectorIndexConfig: {
        ...DEFAULT_VECTOR_INDEX_CONFIG,
        indexName: `${id.toLowerCase()}_preview`,
      },
      retrievalConfig: {
        topK: values.topK,
        minRelevanceThreshold: values.minRelevanceThreshold,
        maxContextSizeChars: 3200,
        searchStrategy: 'Keyword search',
        metadataFilters: ['corridorTag'],
        languageFilters: [...values.supportedLanguages],
        categoryFilters: [values.category],
        publishedOnly: values.publishedOnly,
        requireCitations: values.requireCitations,
        fallbackBehavior: 'Insufficient information human review',
      },
      governance: {
        workspaceAccessScope: 'Active Workspace Only',
        viewerRoles: [
          'Organization Owner',
          'Organization Admin',
          'Operations Manager',
          'Dispatcher',
          'Viewer',
        ],
        editorRoles: ['Organization Owner', 'Organization Admin', 'Operations Manager'],
        reviewerRoles: ['Organization Owner', 'Operations Manager', 'Fleet Manager'],
        publisherRoles: ['Organization Owner', 'Organization Admin'],
        permittedAgentIds: [...values.connectedAgentIds],
        permittedCategories: [values.category],
        reviewCycleDays: 90,
        autoFlagPromptInjection: true,
      },
    };

    set((state) => ({
      knowledgeBases: [created, ...state.knowledgeBases],
    }));
    return created;
  },

  updateKnowledgeBase: (kbId, patch) => {
    set((state) => ({
      knowledgeBases: state.knowledgeBases.map((kb) =>
        kb.id === kbId ? { ...kb, ...patch, lastUpdated: 'Just now (Simulated)' } : kb,
      ),
    }));
  },

  duplicateKnowledgeBase: (kbId) => {
    const src = get().knowledgeBases.find((kb) => kb.id === kbId);
    if (!src) return null;
    const copyId = `KB-${Math.floor(400 + Math.random() * 590)}`;
    const cloned: KnowledgeBase = {
      ...src,
      id: copyId,
      name: `${src.name} (Copy)`,
      publicationStatus: 'Draft',
      connectedAgentIds: [],
      lastUpdated: 'Just now (Simulated)',
      supportedLanguages: [...src.supportedLanguages],
      sourceTypes: [...src.sourceTypes],
      linkedLegacySourceIds: [],
      chunkingConfig: { ...src.chunkingConfig },
      embeddingConfig: { ...src.embeddingConfig },
      vectorIndexConfig: { ...src.vectorIndexConfig, indexName: `${copyId.toLowerCase()}_preview` },
      retrievalConfig: {
        ...src.retrievalConfig,
        metadataFilters: [...src.retrievalConfig.metadataFilters],
        languageFilters: [...src.retrievalConfig.languageFilters],
        categoryFilters: [...src.retrievalConfig.categoryFilters],
      },
      governance: {
        ...src.governance,
        permittedAgentIds: [],
        permittedCategories: [...src.governance.permittedCategories],
        viewerRoles: [...src.governance.viewerRoles],
        editorRoles: [...src.governance.editorRoles],
        reviewerRoles: [...src.governance.reviewerRoles],
        publisherRoles: [...src.governance.publisherRoles],
      },
    };
    set((state) => ({
      knowledgeBases: [cloned, ...state.knowledgeBases],
    }));
    return cloned;
  },

  archiveKnowledgeBase: (kbId, activeWorkspaceAgents) => {
    const target = get().knowledgeBases.find((k) => k.id === kbId);
    if (!target) return { ok: false, error: 'Knowledge Base not found.' };

    const activeIds = new Set(
      activeWorkspaceAgents.filter((a) => a.status !== 'Archived').map((a) => a.id),
    );
    const referencedByAgent = target.connectedAgentIds.filter((id) => activeIds.has(id));
    if (referencedByAgent.length > 0) {
      const names = referencedByAgent
        .map((id) => activeWorkspaceAgents.find((a) => a.id === id)?.name ?? id)
        .join(', ');
      return {
        ok: false,
        error: `Cannot archive "${target.name}" while referenced by active Voice Agent(s): ${names}. Detach agent mappings first.`,
      };
    }

    set((state) => ({
      knowledgeBases: state.knowledgeBases.map((kb) =>
        kb.id === kbId ? { ...kb, publicationStatus: 'Archived' } : kb,
      ),
    }));
    return { ok: true };
  },

  updateKbChunkingConfig: (kbId, cfg) => {
    set((state) => ({
      knowledgeBases: state.knowledgeBases.map((kb) =>
        kb.id === kbId
          ? { ...kb, chunkingConfig: { ...cfg }, lastUpdated: 'Just now (Simulated)' }
          : kb,
      ),
    }));
  },

  updateKbEmbeddingConfig: (kbId, emb, vec) => {
    set((state) => ({
      knowledgeBases: state.knowledgeBases.map((kb) =>
        kb.id === kbId
          ? {
              ...kb,
              embeddingConfig: { ...emb },
              vectorIndexConfig: { ...vec },
              lastUpdated: 'Just now (Simulated)',
            }
          : kb,
      ),
    }));
  },

  updateKbRetrievalConfig: (kbId, cfg) => {
    set((state) => ({
      knowledgeBases: state.knowledgeBases.map((kb) =>
        kb.id === kbId
          ? { ...kb, retrievalConfig: { ...cfg }, lastUpdated: 'Just now (Simulated)' }
          : kb,
      ),
    }));
  },

  registerUploadedDocumentMetadata: ({
    workspaceId,
    values,
    fileSizeBytes,
    fileSizeLabel,
    uploadedBy,
    customExtractedText,
  }) => {
    const existing = get().documents.find(
      (d) =>
        d.workspaceId === workspaceId &&
        d.knowledgeBaseId === values.knowledgeBaseId &&
        d.name.toLowerCase() === values.name.trim().toLowerCase(),
    );

    const id = `DOC-${Math.floor(400 + Math.random() * 590)}`;
    const today = new Date().toISOString().slice(0, 10);
    const extracted =
      customExtractedText?.trim() ||
      values.manualTextEntry?.trim() ||
      `Section 1 — ${values.name.trim()}:\n${values.description.trim()}\n\nSection 2 — Operational Reference (${values.corridorTag}):\nAll policy guidance remains Draft until human review approves publication.`;

    const injectionCheck = detectPromptInjectionPhrases(extracted);

    const createdDoc: KnowledgeDocument = {
      id,
      workspaceId,
      knowledgeBaseId: values.knowledgeBaseId,
      name: values.name.trim(),
      sourceType: values.sourceType,
      category: values.category,
      fileSizeLabel,
      fileSizeBytes,
      language: values.language,
      description: values.description.trim(),
      currentVersionNumber: 'v1.0',
      processingStatus: 'Pending',
      publicationStatus: 'Draft',
      chunkCount: 0,
      uploadedBy,
      uploadDate: today,
      lastModifiedDate: today,
      lastReviewDate: null,
      nextReviewDate: '2027-03-18',
      requiresReviewBeforePublish: values.requiresReviewBeforePublish,
      connectedAgentIds: [],
      extractedText: extracted,
      previewSummary: `Simulated metadata & preview fixture (${values.sourceType}). Never auto-published.`,
      isBundledFixture: false,
      hasPromptInjectionFlag: injectionCheck.flagged,
      metadata: {
        author: uploadedBy,
        department: values.category,
        corridorTag: values.corridorTag.trim(),
        effectiveDate: 'Draft (Unpublished)',
        reviewCycleDays: 90,
        confidentiality: 'Internal Operational Fixture',
        sourceOriginNote:
          values.sourceType === 'Website URL Preview'
            ? `URL Preview config (${values.websitePreviewUrl ?? 'N/A'}) — not crawled`
            : 'In-memory frontend upload metadata only',
      },
      versions: [
        {
          id: `docv-${id}-1`,
          documentId: id,
          versionNumber: 'v1.0',
          createdAt: today,
          createdBy: uploadedBy,
          changeDescription: 'Initial uploaded draft (Simulated)',
          reviewStatus: 'Pending review',
          publicationStatus: 'Draft',
          chunkCount: 0,
          connectedAgentIds: [],
          immutable: false,
          extractedTextSnapshot: extracted,
          metadataSnapshot: {
            author: uploadedBy,
            department: values.category,
            corridorTag: values.corridorTag.trim(),
            effectiveDate: 'Draft (Unpublished)',
            reviewCycleDays: 90,
            confidentiality: 'Internal Operational Fixture',
            sourceOriginNote: 'Initial Draft Revision',
          },
        },
      ],
      reviews: [],
      activityLog: [
        {
          id: `act-${id}-1`,
          timestamp: 'Just now (Simulated)',
          actor: uploadedBy,
          action: 'Metadata Registered',
          detail: injectionCheck.flagged
            ? `Flagged suspicious phrase "${injectionCheck.matchedPattern}". Blocked from agent retrieval.`
            : 'Queued in simulated frontend processing pipeline.',
        },
      ],
    };

    set((state) => ({
      documents: [createdDoc, ...state.documents],
    }));

    return {
      document: createdDoc,
      duplicateWarning: existing
        ? `A document named "${existing.name}" already exists in this Knowledge Base (${existing.id}).`
        : null,
    };
  },

  setDocumentProcessingStatus: (docId, status) => {
    const target = get().documents.find((d) => d.id === docId);
    if (!target) return;

    let generatedChunks: DocumentChunk[] = [];
    if (status === 'Ready') {
      generatedChunks = generateSimulatedChunksForDocument(target);
    }

    set((state) => ({
      documents: state.documents.map((doc) =>
        doc.id === docId
          ? {
              ...doc,
              processingStatus: status,
              chunkCount: status === 'Ready' ? generatedChunks.length : doc.chunkCount,
              lastModifiedDate: new Date().toISOString().slice(0, 10),
              // CRITICAL INVARIANT: Processing completion never auto-publishes policy.
              publicationStatus: doc.publicationStatus,
              activityLog: [
                {
                  id: `act-${Date.now().toString().slice(-4)}`,
                  timestamp: 'Just now (Simulated)',
                  actor: 'Simulated Pipeline',
                  action: `Processing -> ${status}`,
                  detail:
                    status === 'Ready'
                      ? `Prepared ${generatedChunks.length} chunk(s). Publication status remains "${doc.publicationStatus}".`
                      : `Pipeline stage state updated to ${status}.`,
                },
                ...doc.activityLog,
              ],
            }
          : doc,
      ),
      chunks:
        status === 'Ready'
          ? [...state.chunks.filter((c) => c.documentId !== docId), ...generatedChunks]
          : state.chunks,
    }));
  },

  transitionDocumentGovernance: ({
    docId,
    nextStatus,
    actorName,
    actorRole,
    notes,
    scheduledNextReviewDate,
  }) => {
    const doc = get().documents.find((d) => d.id === docId);
    if (!doc) return { ok: false, error: 'Document not found.' };

    const check = validateDocumentGovernanceTransition({
      document: doc,
      nextStatus,
      actorRole,
    });
    if (!check.ok) return check;

    const decisionMap: Record<
      DocumentPublicationStatus,
      'Submitted' | 'Changes requested' | 'Approved' | 'Published' | 'Archived'
    > = {
      Draft: 'Submitted',
      'Awaiting review': 'Submitted',
      'Changes requested': 'Changes requested',
      Approved: 'Approved',
      Published: 'Published',
      Superseded: 'Archived',
      Archived: 'Archived',
    };

    const reviewRecord = buildKnowledgeReviewRecord({
      document: doc,
      reviewerName: actorName,
      reviewerRole: actorRole,
      decision: decisionMap[nextStatus],
      notes,
      scheduledNextReviewDate,
    });

    const today = new Date().toISOString().slice(0, 10);

    set((state) => {
      const updatedVersions: DocumentVersion[] =
        nextStatus === 'Published'
          ? [
              ...doc.versions.map((v) =>
                v.publicationStatus === 'Published'
                  ? {
                      ...v,
                      publicationStatus: 'Superseded' as const,
                      reviewStatus: 'Superseded' as const,
                      immutable: true,
                    }
                  : v,
              ),
              {
                id: `docv-${doc.id}-${doc.versions.length + 1}`,
                documentId: doc.id,
                versionNumber: doc.currentVersionNumber,
                createdAt: today,
                createdBy: actorName,
                changeDescription: notes.trim() || `Published ${doc.currentVersionNumber}`,
                reviewStatus: 'Approved',
                publicationStatus: 'Published',
                chunkCount: doc.chunkCount,
                connectedAgentIds: [...doc.connectedAgentIds],
                immutable: true,
                extractedTextSnapshot: doc.extractedText,
                metadataSnapshot: { ...doc.metadata, effectiveDate: today },
              },
            ]
          : doc.versions;

      return {
        documents: state.documents.map((d) =>
          d.id === docId
            ? {
                ...d,
                publicationStatus: nextStatus,
                lastModifiedDate: today,
                lastReviewDate:
                  nextStatus === 'Published' || nextStatus === 'Approved'
                    ? today
                    : d.lastReviewDate,
                nextReviewDate: scheduledNextReviewDate || d.nextReviewDate,
                versions: updatedVersions,
                reviews: [reviewRecord, ...d.reviews],
                activityLog: [
                  {
                    id: `act-${Date.now().toString().slice(-4)}`,
                    timestamp: 'Just now (Simulated)',
                    actor: actorName,
                    action: `Governance -> ${nextStatus}`,
                    detail: reviewRecord.notes,
                  },
                  ...d.activityLog,
                ],
              }
            : d,
        ),
        chunks:
          nextStatus === 'Published'
            ? state.chunks.map((c) =>
                c.documentId === docId && !c.excludedInDraft && !c.containsInjectionRisk
                  ? { ...c, indexingStatus: 'Indexed (Simulated)' }
                  : c,
              )
            : state.chunks,
      };
    });

    return { ok: true };
  },

  restoreDocumentVersionAsDraft: (docId, versionId, actorName) => {
    const doc = get().documents.find((d) => d.id === docId);
    if (!doc) return { ok: false, error: 'Document not found.' };
    const snap = doc.versions.find((v) => v.id === versionId);
    if (!snap) return { ok: false, error: 'Historical version snapshot not found.' };

    const nextVer = bumpDocumentVersionString(doc.currentVersionNumber);
    const today = new Date().toISOString().slice(0, 10);

    const newDraftVersion: DocumentVersion = {
      id: `docv-${doc.id}-${doc.versions.length + 1}`,
      documentId: doc.id,
      versionNumber: nextVer,
      createdAt: today,
      createdBy: actorName,
      changeDescription: `Restored from historical ${snap.versionNumber} into editable Draft`,
      reviewStatus: 'Pending review',
      publicationStatus: 'Draft',
      chunkCount: snap.chunkCount,
      connectedAgentIds: [...doc.connectedAgentIds],
      immutable: false,
      extractedTextSnapshot: snap.extractedTextSnapshot,
      metadataSnapshot: { ...snap.metadataSnapshot },
    };

    set((state) => ({
      documents: state.documents.map((d) =>
        d.id === docId
          ? {
              ...d,
              currentVersionNumber: nextVer,
              publicationStatus: 'Draft',
              extractedText: snap.extractedTextSnapshot,
              metadata: { ...snap.metadataSnapshot },
              lastModifiedDate: today,
              versions: [...d.versions, newDraftVersion],
              activityLog: [
                {
                  id: `act-${Date.now().toString().slice(-4)}`,
                  timestamp: 'Just now (Simulated)',
                  actor: actorName,
                  action: `Restored ${snap.versionNumber} as Draft ${nextVer}`,
                  detail: 'Published historical snapshots remain immutable for audit citations.',
                },
                ...d.activityLog,
              ],
            }
          : d,
      ),
    }));

    return { ok: true };
  },

  toggleChunkExcludedInDraft: (chunkId, actorName) => {
    const targetChunk = get().chunks.find((c) => c.id === chunkId);
    if (!targetChunk) return { createdNewDraft: false };
    const parentDoc = get().documents.find((d) => d.id === targetChunk.documentId);
    if (!parentDoc) return { createdNewDraft: false };

    const nextExcluded = !targetChunk.excludedInDraft;
    let createdNewDraft = false;
    let newVersion: string | undefined;

    set((state) => {
      let updatedDocs = state.documents;

      // Modifying chunks of a Published document spins a new Draft revision automatically
      if (parentDoc.publicationStatus === 'Published') {
        createdNewDraft = true;
        newVersion = bumpDocumentVersionString(parentDoc.currentVersionNumber);
        const today = new Date().toISOString().slice(0, 10);
        updatedDocs = state.documents.map((d) =>
          d.id === parentDoc.id
            ? {
                ...d,
                currentVersionNumber: newVersion ?? d.currentVersionNumber,
                publicationStatus: 'Draft',
                lastModifiedDate: today,
                activityLog: [
                  {
                    id: `act-${Date.now().toString().slice(-4)}`,
                    timestamp: 'Just now (Simulated)',
                    actor: actorName,
                    action: `Created Draft ${newVersion}`,
                    detail: `Chunk ${chunkId} toggled in draft configuration while published snapshot remains immutable.`,
                  },
                  ...d.activityLog,
                ],
              }
            : d,
        );
      }

      return {
        documents: updatedDocs,
        chunks: state.chunks.map((c) =>
          c.id === chunkId
            ? {
                ...c,
                excludedInDraft: nextExcluded,
                documentVersion: newVersion ?? c.documentVersion,
                indexingStatus: nextExcluded
                  ? 'Excluded in Draft'
                  : c.containsInjectionRisk
                    ? 'Flagged'
                    : 'Pending Index',
              }
            : c,
        ),
      };
    });

    return { createdNewDraft, newVersion };
  },

  clearDocumentSecurityFlag: (docId, actorName) => {
    set((state) => ({
      documents: state.documents.map((d) =>
        d.id === docId
          ? {
              ...d,
              hasPromptInjectionFlag: false,
              activityLog: [
                {
                  id: `act-${Date.now().toString().slice(-4)}`,
                  timestamp: 'Just now (Simulated)',
                  actor: actorName,
                  action: 'Security Warning Reviewed',
                  detail: 'Operator reviewed and cleared prompt-injection flag.',
                },
                ...d.activityLog,
              ],
            }
          : d,
      ),
      chunks: state.chunks.map((c) =>
        c.documentId === docId
          ? { ...c, containsInjectionRisk: false, indexingStatus: 'Pending Index' }
          : c,
      ),
    }));
  },

  upsertAgentMapping: (mapping) => {
    set((state) => {
      const exists = state.agentMappings.some((m) => m.agentId === mapping.agentId);
      const nextMappings = exists
        ? state.agentMappings.map((m) => (m.agentId === mapping.agentId ? mapping : m))
        : [...state.agentMappings, mapping];

      const nextKbs = state.knowledgeBases.map((kb) => {
        if (kb.workspaceId !== mapping.workspaceId) return kb;
        const shouldConnect = mapping.attachedKnowledgeBaseIds.includes(kb.id);
        const filtered = kb.connectedAgentIds.filter((id) => id !== mapping.agentId);
        return {
          ...kb,
          connectedAgentIds: shouldConnect ? [...filtered, mapping.agentId] : filtered,
        };
      });

      return {
        agentMappings: nextMappings,
        knowledgeBases: nextKbs,
      };
    });
  },

  createFaqEntry: (workspaceId, values, actorName) => {
    const entry: FAQEntry = {
      id: `FAQ-${Math.floor(400 + Math.random() * 590)}`,
      workspaceId,
      knowledgeBaseId: values.knowledgeBaseId,
      question: values.question.trim(),
      approvedAnswer: values.approvedAnswer.trim(),
      category: values.category,
      language: values.language,
      alternativeVariations: (values.alternativeVariationsText ?? '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      relatedDocumentId: values.relatedDocumentId ?? null,
      publicationStatus: 'Draft',
      lastReviewedDate: new Date().toISOString().slice(0, 10),
      createdBy: actorName,
    };

    set((state) => ({
      faqEntries: [entry, ...state.faqEntries],
    }));
    return entry;
  },

  duplicateFaqEntry: (faqId, actorName) => {
    const src = get().faqEntries.find((f) => f.id === faqId);
    if (!src) return null;
    const copy: FAQEntry = {
      ...src,
      id: `FAQ-${Math.floor(400 + Math.random() * 590)}`,
      question: `${src.question} (Copy)`,
      publicationStatus: 'Draft',
      lastReviewedDate: new Date().toISOString().slice(0, 10),
      createdBy: actorName,
      alternativeVariations: [...src.alternativeVariations],
    };
    set((state) => ({ faqEntries: [copy, ...state.faqEntries] }));
    return copy;
  },

  transitionFaqStatus: (faqId, status) => {
    set((state) => ({
      faqEntries: state.faqEntries.map((f) =>
        f.id === faqId
          ? {
              ...f,
              publicationStatus: status,
              lastReviewedDate: new Date().toISOString().slice(0, 10),
            }
          : f,
      ),
    }));
  },

  reportKnowledgeGap: (params) => {
    const gap: KnowledgeGap = {
      id: `GAP-${Math.floor(600 + Math.random() * 390)}`,
      workspaceId: params.workspaceId,
      question: params.question,
      missingTopic: params.missingTopic,
      relatedAgentId: params.relatedAgentId,
      relatedAgentName: params.relatedAgentName,
      relatedConversationId: params.relatedConversationId,
      suggestedCategory: params.suggestedCategory,
      assignedOwner: params.assignedOwner,
      status: 'Open',
      reportedAt: 'Just now (Simulated)',
    };
    set((state) => ({
      knowledgeGaps: [gap, ...state.knowledgeGaps],
    }));
    return gap;
  },

  updateKnowledgeGapOwner: (gapId, owner) => {
    set((state) => ({
      knowledgeGaps: state.knowledgeGaps.map((g) =>
        g.id === gapId ? { ...g, assignedOwner: owner } : g,
      ),
    }));
  },

  createDraftFromGap: (gapId, targetType, actorName) => {
    const gap = get().knowledgeGaps.find((g) => g.id === gapId);
    if (!gap) return;
    const targetKb =
      get().knowledgeBases.find(
        (k) => k.workspaceId === gap.workspaceId && k.category === gap.suggestedCategory,
      ) ?? get().knowledgeBases.find((k) => k.workspaceId === gap.workspaceId);
    if (!targetKb) return;

    if (targetType === 'faq') {
      const faq = get().createFaqEntry(
        gap.workspaceId,
        {
          knowledgeBaseId: targetKb.id,
          question: gap.question,
          approvedAnswer: 'DRAFT POLICY — Pending Operations Manager verification and approval.',
          category: gap.suggestedCategory,
          language: targetKb.primaryLanguage,
          alternativeVariationsText: gap.missingTopic,
          relatedDocumentId: null,
        },
        actorName,
      );
      set((state) => ({
        knowledgeGaps: state.knowledgeGaps.map((g) =>
          g.id === gapId ? { ...g, status: 'Draft Created', linkedFaqId: faq.id } : g,
        ),
      }));
    } else {
      const { document } = get().registerUploadedDocumentMetadata({
        workspaceId: gap.workspaceId,
        values: {
          knowledgeBaseId: targetKb.id,
          name: `${gap.missingTopic} Draft SOP.md`,
          sourceType: 'Manual Text Entry',
          category: gap.suggestedCategory,
          language: targetKb.primaryLanguage,
          description: `Draft policy created from unresolved query (${gap.id}).`,
          corridorTag: 'All Corridors',
          requiresReviewBeforePublish: true,
          manualTextEntry: `DRAFT SOP FOR REVIEW\nQuestion: ${gap.question}\n\nNote: Do not treat as published policy until reviewed and approved by Operations Manager.`,
        },
        fileSizeBytes: 2048,
        fileSizeLabel: '2 KB (Draft)',
        uploadedBy: actorName,
      });
      set((state) => ({
        knowledgeGaps: state.knowledgeGaps.map((g) =>
          g.id === gapId
            ? { ...g, status: 'Draft Created', linkedDraftDocumentId: document.id }
            : g,
        ),
      }));
    }
  },

  linkGapToDocument: (gapId, docId) => {
    set((state) => ({
      knowledgeGaps: state.knowledgeGaps.map((g) =>
        g.id === gapId ? { ...g, linkedDraftDocumentId: docId, status: 'Draft Created' } : g,
      ),
    }));
  },

  resolveKnowledgeGap: (gapId) => {
    set((state) => ({
      knowledgeGaps: state.knowledgeGaps.map((g) =>
        g.id === gapId ? { ...g, status: 'Resolved' } : g,
      ),
    }));
  },

  resetKnowledgeStore: () =>
    set({
      knowledgeBases: cloneKnowledgeBases(),
      documents: cloneDocuments(),
      chunks: cloneChunks(),
      faqEntries: INITIAL_FAQ_ENTRIES.map((f) => ({
        ...f,
        alternativeVariations: [...f.alternativeVariations],
      })),
      knowledgeGaps: INITIAL_KNOWLEDGE_GAPS.map((g) => ({ ...g })),
      agentMappings: INITIAL_AGENT_KNOWLEDGE_MAPPINGS.map((m) => ({
        ...m,
        attachedKnowledgeBaseIds: [...m.attachedKnowledgeBaseIds],
        permittedCategories: [...m.permittedCategories],
      })),
    }),
}));
