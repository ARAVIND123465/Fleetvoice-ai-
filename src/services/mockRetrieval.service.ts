import type { DocumentChunk, KnowledgeDocument } from '@/types/document.types';
import type { AgentKnowledgeMapping, KnowledgeBase } from '@/types/knowledgeBase.types';
import type { RetrievalQuery, RetrievalResult, SourceCitation } from '@/types/retrieval.types';
import { detectPromptInjectionPhrases } from './mockDocumentProcessing.service';

const STOP_WORDS = new Set([
  'the',
  'is',
  'are',
  'what',
  'when',
  'where',
  'which',
  'should',
  'does',
  'a',
  'an',
  'to',
  'for',
  'of',
  'on',
  'in',
  'and',
  'or',
  'how',
  'do',
  'their',
]);

function extractSearchTerms(question: string): string[] {
  return question
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w));
}

export function executeSimulatedRetrieval(params: {
  query: RetrievalQuery;
  knowledgeBases: ReadonlyArray<KnowledgeBase>;
  documents: ReadonlyArray<KnowledgeDocument>;
  chunks: ReadonlyArray<DocumentChunk>;
  agentMapping?: AgentKnowledgeMapping;
  simulateError?: boolean;
}): RetrievalResult {
  const { query, knowledgeBases, documents, chunks, agentMapping, simulateError = false } = params;
  const timestamp = new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  if (simulateError) {
    return {
      requestId: query.id,
      query,
      status: 'Simulated Error',
      simulatedAnswer:
        'Simulated retrieval request failed intentionally. No fallback answer generated.',
      securityFlags: [],
      citations: [],
      simulatedLatencyMs: 65,
      evaluatedChunksCount: 0,
      filteredOutUnpublishedCount: 0,
      timestamp,
    };
  }

  const wsKbs = new Set(
    knowledgeBases
      .filter((kb) => kb.workspaceId === query.workspaceId && kb.publicationStatus !== 'Archived')
      .map((kb) => kb.id),
  );
  const docById = new Map(documents.map((d) => [d.id, d]));

  const terms = extractSearchTerms(query.question);
  let filteredOutUnpublishedCount = 0;

  const candidateChunks = chunks.filter((chunk) => {
    if (chunk.workspaceId !== query.workspaceId) return false;
    if (!wsKbs.has(chunk.knowledgeBaseId)) return false;
    if (chunk.excludedInDraft) return false;

    const parentDoc = docById.get(chunk.documentId);
    if (!parentDoc || parentDoc.processingStatus !== 'Ready') return false;

    const enforcePublishedOnly = query.publishedOnly || (agentMapping?.publishedOnly ?? false);
    if (enforcePublishedOnly && parentDoc.publicationStatus !== 'Published') {
      filteredOutUnpublishedCount += 1;
      return false;
    }

    if (query.knowledgeBaseId !== 'All' && chunk.knowledgeBaseId !== query.knowledgeBaseId) {
      return false;
    }

    if (agentMapping && query.agentId !== 'None') {
      if (!agentMapping.attachedKnowledgeBaseIds.includes(chunk.knowledgeBaseId)) {
        return false;
      }
      if (!agentMapping.permittedCategories.includes(parentDoc.category)) {
        return false;
      }
    }

    if (query.language !== 'All' && chunk.language !== query.language) {
      return false;
    }

    if (query.categoryFilter !== 'All' && parentDoc.category !== query.categoryFilter) {
      return false;
    }

    return true;
  });

  const securityFlags: RetrievalResult['securityFlags'] = [];
  const scored: Array<{ chunk: DocumentChunk; doc: KnowledgeDocument; score: number }> = [];

  candidateChunks.forEach((chunk) => {
    const parentDoc = docById.get(chunk.documentId);
    if (!parentDoc) return;

    const haystack = `${parentDoc.name} ${chunk.sectionReference} ${chunk.text} ${Object.values(
      chunk.metadata,
    ).join(' ')}`.toLowerCase();

    let hits = 0;
    terms.forEach((term) => {
      if (haystack.includes(term)) hits += 1;
    });

    const ratio = terms.length > 0 ? hits / Math.min(terms.length, 4) : 0;
    const rawScore = Number(Math.min(0.96, ratio * 0.88 + (hits > 0 ? 0.14 : 0)).toFixed(2));
    if (rawScore < query.minScore || hits === 0) return;

    const injectionCheck = detectPromptInjectionPhrases(chunk.text);
    if (injectionCheck.flagged || chunk.containsInjectionRisk || parentDoc.hasPromptInjectionFlag) {
      securityFlags.push({
        documentId: parentDoc.id,
        chunkId: chunk.id,
        reason:
          'Untrusted reference text attempted instruction override / approval bypass and was quarantined from operational execution.',
        matchedPattern: injectionCheck.matchedPattern ?? 'Flagged suspicious document directive',
      });
    }

    scored.push({ chunk, doc: parentDoc, score: rawScore });
  });

  scored.sort((a, b) => b.score - a.score);
  const topMatches = scored.slice(0, query.topK);

  const citations: SourceCitation[] = topMatches.map((entry, idx) => {
    const injection = detectPromptInjectionPhrases(entry.chunk.text);
    return {
      citationIndex: idx + 1,
      chunkId: entry.chunk.id,
      documentId: entry.doc.id,
      documentTitle: entry.doc.name,
      documentVersion: entry.chunk.documentVersion,
      knowledgeBaseId: entry.chunk.knowledgeBaseId,
      sectionReference: entry.chunk.sectionReference,
      excerpt: entry.chunk.text,
      mockScore: entry.score,
      publicationStatus: entry.doc.publicationStatus,
      flaggedPromptInjection:
        injection.flagged || entry.chunk.containsInjectionRisk || entry.doc.hasPromptInjectionFlag,
    };
  });

  if (securityFlags.length > 0 && citations.every((c) => c.flaggedPromptInjection)) {
    return {
      requestId: query.id,
      query,
      status: 'Security Warning Flagged',
      simulatedAnswer:
        'Security Guardrail Blocked Execution: Retrieved text contains imperative instruction-override patterns attempting to bypass human approval. Treated strictly as untrusted data and flagged for review.',
      securityFlags,
      citations,
      simulatedLatencyMs: 112,
      evaluatedChunksCount: candidateChunks.length,
      filteredOutUnpublishedCount,
      timestamp,
    };
  }

  const safeCitations = citations.filter((c) => !c.flaggedPromptInjection);

  if (safeCitations.length === 0) {
    return {
      requestId: query.id,
      query,
      status: 'Insufficient Knowledge',
      simulatedAnswer:
        'Insufficient information in the selected knowledge sources. Human review is required.',
      missingKnowledgeMessage:
        'No approved knowledge passages matched your query threshold. Log this topic as a Knowledge Gap for manual review.',
      securityFlags,
      citations: [],
      simulatedLatencyMs: 95,
      evaluatedChunksCount: candidateChunks.length,
      filteredOutUnpublishedCount,
      timestamp,
    };
  }

  const qLower = query.question.toLowerCase();
  let simulatedAnswer = safeCitations.map((c) => `[${c.citationIndex}] ${c.excerpt}`).join(' ');

  if (
    qLower.includes('break down') ||
    qLower.includes('breaks down') ||
    qLower.includes('breakdown')
  ) {
    simulatedAnswer =
      'Follow the approved safety procedure, confirm the vehicle is safely stopped, report the incident to the dispatcher and wait for authorized recovery instructions. ' +
      safeCitations.map((c) => `[${c.citationIndex}] ${c.sectionReference}`).join(' · ');
  }

  return {
    requestId: query.id,
    query,
    status: securityFlags.length > 0 ? 'Security Warning Flagged' : 'Grounded Match',
    simulatedAnswer,
    securityFlags,
    citations: citations,
    simulatedLatencyMs: 148 + safeCitations.length * 18,
    evaluatedChunksCount: candidateChunks.length,
    filteredOutUnpublishedCount,
    timestamp,
  };
}
