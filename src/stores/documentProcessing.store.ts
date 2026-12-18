import { create } from 'zustand';
import { INITIAL_KNOWLEDGE_DOCUMENTS } from '@/data/documents.mock';
import {
  advanceProcessingJobStep,
  createDocumentProcessingJob,
} from '@/services/mockDocumentProcessing.service';
import type { DocumentProcessingJob, KnowledgeDocument } from '@/types/document.types';

function seedJobs(): DocumentProcessingJob[] {
  return INITIAL_KNOWLEDGE_DOCUMENTS.map((doc) =>
    createDocumentProcessingJob({
      doc,
      startImmediateReady: doc.processingStatus === 'Ready',
      simulateFailureStage: doc.processingStatus === 'Failed' ? 2 : undefined,
    }),
  );
}

export interface DocumentProcessingStoreState {
  jobs: DocumentProcessingJob[];
  pollingActive: boolean;

  enqueueDocumentJob: (
    doc: KnowledgeDocument,
    simulateFailureStage?: number,
  ) => DocumentProcessingJob;
  stepActiveJobs: () => DocumentProcessingJob[];
  retryFailedJob: (documentId: string) => DocumentProcessingJob | null;
  resetProcessingStore: () => void;
}

export const useDocumentProcessingStore = create<DocumentProcessingStoreState>((set, get) => ({
  jobs: seedJobs(),
  pollingActive: false,

  enqueueDocumentJob: (doc, simulateFailureStage) => {
    const job = createDocumentProcessingJob({
      doc,
      startImmediateReady: false,
      simulateFailureStage,
    });
    set((state) => ({
      jobs: [job, ...state.jobs.filter((j) => j.documentId !== doc.id)],
      pollingActive: job.currentStatus !== 'Ready' && job.currentStatus !== 'Failed',
    }));
    return job;
  },

  stepActiveJobs: () => {
    const nextJobs = get().jobs.map((job) =>
      job.currentStatus !== 'Ready' && job.currentStatus !== 'Failed'
        ? advanceProcessingJobStep(job)
        : job,
    );
    const anyActive = nextJobs.some(
      (j) => j.currentStatus !== 'Ready' && j.currentStatus !== 'Failed',
    );
    set({
      jobs: nextJobs,
      pollingActive: anyActive,
    });
    return nextJobs;
  },

  retryFailedJob: (documentId) => {
    const target = get().jobs.find((j) => j.documentId === documentId);
    if (!target) return null;

    const resetJob: DocumentProcessingJob = createDocumentProcessingJob({
      doc: {
        ...INITIAL_KNOWLEDGE_DOCUMENTS[0],
        id: target.documentId,
        workspaceId: target.workspaceId,
        knowledgeBaseId: target.knowledgeBaseId,
        name: target.documentName,
        processingStatus: 'Ready',
        publicationStatus: 'Draft',
      },
      startImmediateReady: true,
    });

    set((state) => ({
      jobs: state.jobs.map((j) => (j.documentId === documentId ? resetJob : j)),
      pollingActive: false,
    }));
    return resetJob;
  },

  resetProcessingStore: () => set({ jobs: seedJobs(), pollingActive: false }),
}));
