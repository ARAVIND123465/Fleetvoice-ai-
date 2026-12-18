import type { DocumentChunk, DocumentVersion, KnowledgeDocument } from '@/types/document.types';
import type {
  ChunkingConfiguration,
  KnowledgeBase,
  KnowledgeCategory,
} from '@/types/knowledgeBase.types';
import type { RetrievalAnalyticsPoint, RetrievalResult } from '@/types/retrieval.types';

export interface KnowledgeKPIs {
  totalKnowledgeBases: number;
  totalDocuments: number;
  publishedDocuments: number;
  awaitingReviewDocuments: number;
  indexedDocuments: number;
  failedProcessingDocuments: number;
  connectedAgentsCount: number;
  simulatedRetrievalRequests: number;
  documentsRequiringUpdates: number;
}

export function calculateKnowledgeKPIs(params: {
  knowledgeBases: ReadonlyArray<KnowledgeBase>;
  documents: ReadonlyArray<KnowledgeDocument>;
  retrievalHistoryCount: number;
}): KnowledgeKPIs {
  const { knowledgeBases, documents, retrievalHistoryCount } = params;
  const activeKbs = knowledgeBases.filter((kb) => kb.publicationStatus !== 'Archived');
  const uniqueAgents = new Set<string>();
  activeKbs.forEach((kb) => kb.connectedAgentIds.forEach((id) => uniqueAgents.add(id)));

  const today = new Date().toISOString().slice(0, 10);
  return {
    totalKnowledgeBases: activeKbs.length,
    totalDocuments: documents.length,
    publishedDocuments: documents.filter((d) => d.publicationStatus === 'Published').length,
    awaitingReviewDocuments: documents.filter((d) => d.publicationStatus === 'Awaiting review')
      .length,
    indexedDocuments: documents.filter((d) => d.processingStatus === 'Ready').length,
    failedProcessingDocuments: documents.filter((d) => d.processingStatus === 'Failed').length,
    connectedAgentsCount: uniqueAgents.size,
    simulatedRetrievalRequests: retrievalHistoryCount,
    documentsRequiringUpdates: documents.filter(
      (d) =>
        d.publicationStatus === 'Changes requested' ||
        d.hasPromptInjectionFlag ||
        d.nextReviewDate <= today,
    ).length,
  };
}

export interface ChunkPreviewSegment {
  index: number;
  sectionTitle: string;
  text: string;
  charCount: number;
  estimatedTokenCount: number;
}

export function previewTextChunking(
  sampleText: string,
  config: ChunkingConfiguration,
): ChunkPreviewSegment[] {
  const normalized = sampleText.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  const size = Math.max(200, Math.min(2400, config.chunkSizeChars));
  const overlap = Math.min(config.chunkOverlapChars, Math.floor(size * 0.45));
  const segments: ChunkPreviewSegment[] = [];

  if (config.strategy === 'Section-based chunking') {
    const blocks = normalized.split(/\n{2,}/).filter((b) => b.trim().length > 0);
    blocks.forEach((block, idx) => {
      const firstLine = block.split('\n')[0]?.slice(0, 64) ?? `Section ${idx + 1}`;
      segments.push({
        index: idx + 1,
        sectionTitle: config.preserveSectionHeadings ? firstLine : `Segment ${idx + 1}`,
        text: block.slice(0, size),
        charCount: Math.min(block.length, size),
        estimatedTokenCount: Math.max(1, Math.ceil(Math.min(block.length, size) / 4)),
      });
    });
    return segments;
  }

  // Deterministic sliding window over simulated text (covers Fixed-size, Recursive, and Semantic Preview)
  const step = Math.max(50, size - overlap);
  let cursor = 0;
  let count = 0;
  while (cursor < normalized.length && count < 20) {
    count += 1;
    const slice = normalized.slice(cursor, cursor + size).trim();
    if (slice) {
      segments.push({
        index: count,
        sectionTitle:
          config.strategy === 'Semantic chunking preview'
            ? `Semantic Topic Preview ${count}`
            : `Chunk Segment ${count}`,
        text: slice,
        charCount: slice.length,
        estimatedTokenCount: Math.max(1, Math.ceil(slice.length / 4)),
      });
    }
    if (cursor + size >= normalized.length) break;
    cursor += step;
  }

  return segments;
}

export interface DocumentVersionDiff {
  chunkDelta: number;
  metadataChangedFields: string[];
  addedTextLines: string[];
  removedTextLines: string[];
}

export function compareDocumentVersions(
  older: DocumentVersion,
  newer: DocumentVersion,
): DocumentVersionDiff {
  const oldLines = new Set(
    older.extractedTextSnapshot
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean),
  );
  const newLines = new Set(
    newer.extractedTextSnapshot
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean),
  );

  const addedTextLines = Array.from(newLines).filter((l) => !oldLines.has(l));
  const removedTextLines = Array.from(oldLines).filter((l) => !newLines.has(l));

  const metadataChangedFields: string[] = [];
  const oldMeta = older.metadataSnapshot;
  const newMeta = newer.metadataSnapshot;
  if (oldMeta.department !== newMeta.department) metadataChangedFields.push('department');
  if (oldMeta.corridorTag !== newMeta.corridorTag) metadataChangedFields.push('corridorTag');
  if (oldMeta.effectiveDate !== newMeta.effectiveDate) metadataChangedFields.push('effectiveDate');
  if (oldMeta.reviewCycleDays !== newMeta.reviewCycleDays) {
    metadataChangedFields.push('reviewCycleDays');
  }

  return {
    chunkDelta: newer.chunkCount - older.chunkCount,
    metadataChangedFields,
    addedTextLines,
    removedTextLines,
  };
}

export interface KnowledgeAnalyticsSummary {
  totalRetrievals: number;
  retrievalSuccessRatePct: number;
  insufficientRatePct: number;
  flaggedInjectionCount: number;
  kbDistribution: RetrievalAnalyticsPoint[];
  docTypeDistribution: RetrievalAnalyticsPoint[];
  processingStatusDistribution: RetrievalAnalyticsPoint[];
  publicationSplit: RetrievalAnalyticsPoint[];
  retrievalVolumeTrend: RetrievalAnalyticsPoint[];
  topDocuments: RetrievalAnalyticsPoint[];
  agentUsageSeries: RetrievalAnalyticsPoint[];
  categoryCoverage: RetrievalAnalyticsPoint[];
}

export function deriveKnowledgeAnalytics(params: {
  knowledgeBases: ReadonlyArray<KnowledgeBase>;
  documents: ReadonlyArray<KnowledgeDocument>;
  chunks: ReadonlyArray<DocumentChunk>;
  retrievalHistory: ReadonlyArray<RetrievalResult>;
  kbFilter: string;
  agentFilter: string;
  categoryFilter: 'All' | KnowledgeCategory;
}): KnowledgeAnalyticsSummary {
  const {
    knowledgeBases,
    documents,
    chunks,
    retrievalHistory,
    kbFilter,
    agentFilter,
    categoryFilter,
  } = params;

  const filteredDocs = documents.filter((doc) => {
    if (kbFilter !== 'All' && doc.knowledgeBaseId !== kbFilter) return false;
    if (agentFilter !== 'All' && !doc.connectedAgentIds.includes(agentFilter)) return false;
    if (categoryFilter !== 'All' && doc.category !== categoryFilter) return false;
    return true;
  });

  const filteredRuns = retrievalHistory.filter((run) => {
    if (kbFilter !== 'All' && run.query.knowledgeBaseId !== kbFilter) return false;
    if (agentFilter !== 'All' && run.query.agentId !== agentFilter) return false;
    if (categoryFilter !== 'All' && run.query.categoryFilter !== categoryFilter) return false;
    return true;
  });

  const groundedCount = filteredRuns.filter((r) => r.status === 'Grounded Match').length;
  const insufficientCount = filteredRuns.filter(
    (r) => r.status === 'Insufficient Knowledge',
  ).length;
  const totalRuns = filteredRuns.length;

  const docTypeMap = new Map<string, number>();
  const procMap = new Map<string, number>();
  const pubMap = new Map<string, number>();
  const catMap = new Map<string, number>();

  filteredDocs.forEach((doc) => {
    docTypeMap.set(doc.sourceType, (docTypeMap.get(doc.sourceType) ?? 0) + 1);
    procMap.set(doc.processingStatus, (procMap.get(doc.processingStatus) ?? 0) + 1);
    pubMap.set(doc.publicationStatus, (pubMap.get(doc.publicationStatus) ?? 0) + 1);
    catMap.set(doc.category, (catMap.get(doc.category) ?? 0) + 1);
  });

  const kbDistribution = knowledgeBases.slice(0, 6).map((kb) => ({
    label: kb.name.split(' ').slice(0, 2).join(' '),
    value: documents.filter((d) => d.knowledgeBaseId === kb.id).length,
    secondary: chunks.filter((c) => c.knowledgeBaseId === kb.id).length,
  }));

  const hitCounts = new Map<string, number>();
  filteredRuns.forEach((run) => {
    run.citations.forEach((c) => {
      hitCounts.set(
        c.documentTitle.slice(0, 26),
        (hitCounts.get(c.documentTitle.slice(0, 26)) ?? 0) + 1,
      );
    });
  });

  const agentCounts = new Map<string, number>();
  knowledgeBases.forEach((kb) => {
    kb.connectedAgentIds.forEach((agId) => {
      agentCounts.set(agId, (agentCounts.get(agId) ?? 0) + 1);
    });
  });

  return {
    totalRetrievals: totalRuns,
    retrievalSuccessRatePct: totalRuns > 0 ? Math.round((groundedCount / totalRuns) * 100) : 100,
    insufficientRatePct: totalRuns > 0 ? Math.round((insufficientCount / totalRuns) * 100) : 0,
    flaggedInjectionCount: filteredDocs.filter((d) => d.hasPromptInjectionFlag).length,
    kbDistribution,
    docTypeDistribution: Array.from(docTypeMap.entries()).map(([label, value]) => ({
      label,
      value,
    })),
    processingStatusDistribution: Array.from(procMap.entries()).map(([label, value]) => ({
      label,
      value,
    })),
    publicationSplit: Array.from(pubMap.entries()).map(([label, value]) => ({
      label,
      value,
    })),
    retrievalVolumeTrend: [
      { label: 'Mon', value: 12, secondary: 1 },
      { label: 'Tue', value: 16, secondary: 2 },
      { label: 'Wed', value: 19, secondary: 1 },
      { label: 'Thu', value: 24, secondary: 3 },
      { label: 'Fri', value: 21 + totalRuns, secondary: insufficientCount },
    ],
    topDocuments:
      hitCounts.size > 0
        ? Array.from(hitCounts.entries()).map(([label, value]) => ({ label, value }))
        : filteredDocs.slice(0, 4).map((d, i) => ({
            label: d.name.slice(0, 26),
            value: Math.max(1, 5 - i),
          })),
    agentUsageSeries: Array.from(agentCounts.entries()).map(([label, value]) => ({
      label,
      value,
    })),
    categoryCoverage: Array.from(catMap.entries()).map(([label, value]) => ({
      label: label.split(' ').slice(0, 2).join(' '),
      value,
    })),
  };
}
