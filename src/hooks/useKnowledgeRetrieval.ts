import { useCallback } from 'react';
import type { RetrievalQueryValues } from '@/schemas/retrieval.schema';
import { useRetrievalPlaygroundStore } from '@/stores/retrievalPlayground.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import type { RetrievalResult } from '@/types/retrieval.types';

export function useKnowledgeRetrieval() {
  const workspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const activeResult = useRetrievalPlaygroundStore((s) => s.activeResult);
  const comparisonResult = useRetrievalPlaygroundStore((s) => s.comparisonResult);
  const history = useRetrievalPlaygroundStore((s) => s.history);
  const runQuery = useRetrievalPlaygroundStore((s) => s.runQuery);
  const resetPlayground = useRetrievalPlaygroundStore((s) => s.resetPlayground);

  const runSimulatedQuery = useCallback(
    (
      values: RetrievalQueryValues,
      options?: { saveAsComparison?: boolean; simulateError?: boolean },
    ): RetrievalResult => {
      return runQuery({
        query: {
          id: `RET-${Date.now().toString().slice(-4)}`,
          workspaceId,
          question: values.question,
          knowledgeBaseId: values.knowledgeBaseId,
          agentId: values.agentId,
          language: values.language,
          categoryFilter: values.categoryFilter,
          topK: values.topK,
          minScore: values.minScore,
          searchStrategy: values.searchStrategy,
          publishedOnly: values.publishedOnly,
          requireCitations: values.requireCitations,
          requestedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
        saveAsComparison: options?.saveAsComparison,
        simulateError: options?.simulateError,
      });
    },
    [workspaceId, runQuery],
  );

  return {
    activeResult,
    comparisonResult,
    history,
    runSimulatedQuery,
    resetPlayground,
  };
}
