import { useAuthStore } from '@/stores/auth.store';
import { useKnowledgeBaseStore } from '@/stores/knowledgeBase.store';
import type { DocumentPublicationStatus } from '@/types/document.types';

export function useKnowledgeReview() {
  const actorName = useAuthStore((s) => s.user.fullName);
  const actorRole = useAuthStore((s) => s.user.role);
  const transitionDocumentGovernance = useKnowledgeBaseStore((s) => s.transitionDocumentGovernance);
  const restoreDocumentVersionAsDraft = useKnowledgeBaseStore(
    (s) => s.restoreDocumentVersionAsDraft,
  );

  const submitAction = (params: {
    docId: string;
    nextStatus: DocumentPublicationStatus;
    notes: string;
    scheduledNextReviewDate?: string;
  }) =>
    transitionDocumentGovernance({
      docId: params.docId,
      nextStatus: params.nextStatus,
      actorName,
      actorRole,
      notes: params.notes,
      scheduledNextReviewDate: params.scheduledNextReviewDate,
    });

  const restoreVersion = (docId: string, versionId: string) =>
    restoreDocumentVersionAsDraft(docId, versionId, actorName);

  return {
    actorName,
    actorRole,
    submitAction,
    restoreVersion,
  };
}
