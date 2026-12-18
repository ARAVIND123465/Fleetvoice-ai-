import { create } from 'zustand';
import { executeSimulatedRetrieval } from '@/services/mockRetrieval.service';
import type { RetrievalQuery, RetrievalResult } from '@/types/retrieval.types';
import { useKnowledgeBaseStore } from './knowledgeBase.store';

export interface RetrievalPlaygroundStoreState {
  activeResult: RetrievalResult | null;
  comparisonResult: RetrievalResult | null;
  history: RetrievalResult[];

  runQuery: (params: {
    query: RetrievalQuery;
    saveAsComparison?: boolean;
    simulateError?: boolean;
  }) => RetrievalResult;

  resetPlayground: () => void;
  resetRetrievalHistory: () => void;
}

export const useRetrievalPlaygroundStore = create<RetrievalPlaygroundStoreState>((set) => ({
  activeResult: null,
  comparisonResult: null,
  history: [],

  runQuery: ({ query, saveAsComparison = false, simulateError = false }) => {
    const kbState = useKnowledgeBaseStore.getState();
    const mapping =
      query.agentId !== 'None'
        ? kbState.agentMappings.find((m) => m.agentId === query.agentId)
        : undefined;

    const result = executeSimulatedRetrieval({
      query,
      knowledgeBases: kbState.knowledgeBases,
      documents: kbState.documents,
      chunks: kbState.chunks,
      agentMapping: mapping,
      simulateError,
    });

    if (saveAsComparison) {
      set({ comparisonResult: result });
    } else {
      set((state) => ({
        activeResult: result,
        history: [result, ...state.history].slice(0, 40),
      }));
    }

    return result;
  },

  resetPlayground: () =>
    set({
      activeResult: null,
      comparisonResult: null,
    }),

  resetRetrievalHistory: () =>
    set({
      activeResult: null,
      comparisonResult: null,
      history: [],
    }),
}));
