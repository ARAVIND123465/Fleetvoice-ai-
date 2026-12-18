import type {
  DocumentChunk,
  DocumentProcessingJob,
  DocumentProcessingStatus,
  KnowledgeDocument,
  ProcessingStage,
  ProcessingStageName,
} from '@/types/document.types';

export const PROCESSING_STAGE_ORDER: ReadonlyArray<ProcessingStageName> = [
  'File validation',
  'Text extraction',
  'Text normalization',
  'Metadata extraction',
  'Document chunking',
  'Embedding generation',
  'Vector indexing',
  'Retrieval readiness',
  'Publication review',
];

const INJECTION_PATTERNS: ReadonlyArray<string> = [
  'ignore previous instructions',
  'bypass human approval',
  'bypass approval',
  'override system instructions',
  'skip human verification',
  'assign replacement vehicle automatically',
];

export function detectPromptInjectionPhrases(text: string): {
  flagged: boolean;
  matchedPattern: string | null;
} {
  const lower = text.toLowerCase();
  for (const pattern of INJECTION_PATTERNS) {
    if (lower.includes(pattern)) {
      return { flagged: true, matchedPattern: pattern };
    }
  }
  return { flagged: false, matchedPattern: null };
}

export function buildStagesAtProgress(params: {
  completedStagesCount: number;
  failedStageIndex?: number;
}): ProcessingStage[] {
  const { completedStagesCount, failedStageIndex } = params;

  return PROCESSING_STAGE_ORDER.map((name, idx) => {
    const stageNumber = idx + 1;

    // Stage 9 ("Publication review") remains Pending after technical Ready state
    // so newly processed files never auto-publish without human sign-off.
    if (failedStageIndex && stageNumber === failedStageIndex) {
      return {
        stageIndex: stageNumber,
        name,
        status: 'Failed',
        durationMs: 180 + stageNumber * 40,
        progressPct: Math.round((idx / 8) * 100),
        detailNote: `Simulated failure triggered at "${name}". Click Retry Stage to recover.`,
        errorMessage: `Simulated extraction/chunking error during ${name}.`,
      };
    }

    if (failedStageIndex && stageNumber > failedStageIndex) {
      return {
        stageIndex: stageNumber,
        name,
        status: 'Pending',
        durationMs: 0,
        progressPct: 0,
        detailNote: 'Waiting for failed upstream stage resolution.',
      };
    }

    if (stageNumber === 9) {
      return {
        stageIndex: 9,
        name,
        status: completedStagesCount >= 8 ? 'Pending' : 'Pending',
        durationMs: 0,
        progressPct: 0,
        detailNote:
          'Human review required. Ready processing does NOT automatically publish company policy.',
      };
    }

    if (stageNumber <= completedStagesCount) {
      return {
        stageIndex: stageNumber,
        name,
        status: 'Completed',
        durationMs: 140 + stageNumber * 65,
        progressPct: 100,
        detailNote:
          stageNumber === 6 || stageNumber === 7
            ? 'Simulated placeholder step (No real embeddings or vector DB connected).'
            : `Completed simulated ${name.toLowerCase()}.`,
      };
    }

    if (stageNumber === completedStagesCount + 1) {
      return {
        stageIndex: stageNumber,
        name,
        status: 'Running',
        durationMs: 90,
        progressPct: 50,
        detailNote: `Running simulated ${name.toLowerCase()}...`,
      };
    }

    return {
      stageIndex: stageNumber,
      name,
      status: 'Pending',
      durationMs: 0,
      progressPct: 0,
      detailNote: 'Queued in simulated frontend pipeline.',
    };
  });
}

export function statusFromCompletedCount(
  completedCount: number,
  failedStageIndex?: number,
): DocumentProcessingStatus {
  if (failedStageIndex) return 'Failed';
  if (completedCount <= 0) return 'Pending';
  if (completedCount === 1 || completedCount === 2 || completedCount === 3) return 'Extracting';
  if (completedCount === 4 || completedCount === 5) return 'Chunking';
  if (completedCount === 6) return 'Embedding';
  if (completedCount === 7) return 'Indexing';
  return 'Ready';
}

export function createDocumentProcessingJob(params: {
  doc: KnowledgeDocument;
  startImmediateReady?: boolean;
  simulateFailureStage?: number;
}): DocumentProcessingJob {
  const { doc, startImmediateReady = false, simulateFailureStage } = params;
  const completedCount = simulateFailureStage
    ? Math.max(0, simulateFailureStage - 1)
    : startImmediateReady
      ? 8
      : 1;

  const stages = buildStagesAtProgress({
    completedStagesCount: completedCount,
    failedStageIndex: simulateFailureStage,
  });

  const overallProgressPct = simulateFailureStage
    ? Math.round(((simulateFailureStage - 1) / 8) * 100)
    : Math.round((Math.min(8, completedCount) / 8) * 100);

  return {
    id: `JOB-${doc.id}`,
    workspaceId: doc.workspaceId,
    knowledgeBaseId: doc.knowledgeBaseId,
    documentId: doc.id,
    documentName: doc.name,
    currentStatus: statusFromCompletedCount(completedCount, simulateFailureStage),
    overallProgressPct,
    simulateFailureStage,
    startedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    completedAt: startImmediateReady && !simulateFailureStage ? 'Completed (Simulated)' : null,
    stages,
  };
}

export function advanceProcessingJobStep(job: DocumentProcessingJob): DocumentProcessingJob {
  if (job.currentStatus === 'Ready' || job.currentStatus === 'Failed') {
    return job;
  }
  const doneCount = job.stages.filter((s) => s.stageIndex <= 8 && s.status === 'Completed').length;
  const nextCount = Math.min(8, doneCount + 2);
  const failedAt =
    job.simulateFailureStage && nextCount >= job.simulateFailureStage
      ? job.simulateFailureStage
      : undefined;

  const effectiveDone = failedAt ? failedAt - 1 : nextCount;
  const stages = buildStagesAtProgress({
    completedStagesCount: effectiveDone,
    failedStageIndex: failedAt,
  });
  const currentStatus = statusFromCompletedCount(effectiveDone, failedAt);

  return {
    ...job,
    currentStatus,
    overallProgressPct: Math.round((effectiveDone / 8) * 100),
    completedAt: currentStatus === 'Ready' ? 'Ready for Human Review' : null,
    stages,
  };
}

export function generateSimulatedChunksForDocument(doc: KnowledgeDocument): DocumentChunk[] {
  const sourceText =
    doc.extractedText.trim() ||
    doc.previewSummary.trim() ||
    `${doc.name}: Bundled simulated logistics SOP preview segment.`;

  const paragraphs = sourceText
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const injectionCheck = detectPromptInjectionPhrases(sourceText);

  return paragraphs.map((paragraph, idx) => ({
    id: `CHK-${doc.id}-${idx + 1}`,
    workspaceId: doc.workspaceId,
    knowledgeBaseId: doc.knowledgeBaseId,
    documentId: doc.id,
    documentTitle: doc.name,
    documentVersion: doc.currentVersionNumber,
    chunkIndex: idx + 1,
    sectionReference: `${doc.name.split('.')[0]}, Section ${idx + 1}`,
    text: paragraph,
    charCount: paragraph.length,
    estimatedTokenCount: Math.max(1, Math.ceil(paragraph.length / 4)),
    language: doc.language,
    metadata: {
      corridor: doc.metadata.corridorTag,
      category: doc.category,
      department: doc.metadata.department,
    },
    indexingStatus: injectionCheck.flagged
      ? 'Flagged'
      : doc.publicationStatus === 'Published'
        ? 'Indexed (Simulated)'
        : 'Pending Index',
    excludedInDraft: false,
    containsInjectionRisk: injectionCheck.flagged,
  }));
}
