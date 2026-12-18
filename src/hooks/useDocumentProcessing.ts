import { useEffect } from 'react';
import { useDocumentProcessingStore } from '@/stores/documentProcessing.store';
import { useKnowledgeBaseStore } from '@/stores/knowledgeBase.store';

export function useDocumentProcessing(): void {
  const pollingActive = useDocumentProcessingStore((s) => s.pollingActive);
  const stepActiveJobs = useDocumentProcessingStore((s) => s.stepActiveJobs);
  const setDocumentProcessingStatus = useKnowledgeBaseStore((s) => s.setDocumentProcessingStatus);

  useEffect(() => {
    if (!pollingActive) return;

    const timer = window.setInterval(() => {
      const updated = stepActiveJobs();
      updated.forEach((job) => {
        const currentDoc = useKnowledgeBaseStore
          .getState()
          .documents.find((d) => d.id === job.documentId);
        if (currentDoc && currentDoc.processingStatus !== job.currentStatus) {
          setDocumentProcessingStatus(job.documentId, job.currentStatus);
        }
      });
    }, 900);

    return () => {
      window.clearInterval(timer);
    };
  }, [pollingActive, stepActiveJobs, setDocumentProcessingStatus]);
}
