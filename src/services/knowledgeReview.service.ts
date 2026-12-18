import type {
  DocumentPublicationStatus,
  KnowledgeDocument,
  KnowledgeReview,
} from '@/types/document.types';
import type { OrganizationRole } from '@/types/workspace.types';

const ALLOWED_TRANSITIONS: Readonly<
  Record<DocumentPublicationStatus, ReadonlyArray<DocumentPublicationStatus>>
> = {
  Draft: ['Awaiting review', 'Archived'],
  'Awaiting review': ['Changes requested', 'Approved', 'Draft'],
  'Changes requested': ['Awaiting review', 'Draft', 'Archived'],
  Approved: ['Published', 'Changes requested', 'Archived'],
  Published: ['Superseded', 'Archived'],
  Superseded: ['Archived'],
  Archived: ['Draft'],
};

const PUBLISH_ROLES = new Set<OrganizationRole>([
  'Organization Owner',
  'Organization Admin',
  'Operations Manager',
]);

const REVIEW_ROLES = new Set<OrganizationRole>([
  'Organization Owner',
  'Organization Admin',
  'Operations Manager',
  'Fleet Manager',
]);

export function canRoleReviewKnowledge(role: OrganizationRole): boolean {
  return REVIEW_ROLES.has(role);
}

export function canRolePublishKnowledge(role: OrganizationRole): boolean {
  return PUBLISH_ROLES.has(role);
}

export function validateDocumentGovernanceTransition(params: {
  document: KnowledgeDocument;
  nextStatus: DocumentPublicationStatus;
  actorRole: OrganizationRole;
}): { ok: true } | { ok: false; error: string } {
  const { document, nextStatus, actorRole } = params;

  const allowed = ALLOWED_TRANSITIONS[document.publicationStatus] ?? [];
  if (!allowed.includes(nextStatus)) {
    return {
      ok: false,
      error: `Invalid governance transition from "${document.publicationStatus}" to "${nextStatus}".`,
    };
  }

  if (nextStatus === 'Approved' || nextStatus === 'Changes requested') {
    if (!canRoleReviewKnowledge(actorRole)) {
      return {
        ok: false,
        error: `Role "${actorRole}" is not authorized in this demo config to approve or request changes.`,
      };
    }
  }

  if (nextStatus === 'Published') {
    if (!canRolePublishKnowledge(actorRole)) {
      return {
        ok: false,
        error: `Role "${actorRole}" cannot publish knowledge documents.`,
      };
    }
    if (document.processingStatus !== 'Ready') {
      return {
        ok: false,
        error: 'Document processing must reach "Ready" before publication.',
      };
    }
    if (document.hasPromptInjectionFlag) {
      return {
        ok: false,
        error:
          'Security Block: Resolve the flagged prompt-injection warning before publishing this document.',
      };
    }
  }

  return { ok: true };
}

export function bumpDocumentVersionString(currentVersion: string): string {
  const match = currentVersion.match(/^v(\d+)\.(\d+)$/);
  if (!match) return 'v1.1';
  const major = Number(match[1]);
  const minor = Number(match[2]) + 1;
  return `v${major}.${minor}`;
}

export function buildKnowledgeReviewRecord(params: {
  document: KnowledgeDocument;
  reviewerName: string;
  reviewerRole: OrganizationRole;
  decision: KnowledgeReview['decision'];
  notes: string;
  scheduledNextReviewDate?: string;
}): KnowledgeReview {
  return {
    id: `rev-${Date.now().toString().slice(-5)}`,
    documentId: params.document.id,
    versionNumber: params.document.currentVersionNumber,
    reviewerName: params.reviewerName,
    reviewerRole: params.reviewerRole,
    decision: params.decision,
    notes: params.notes.trim() || `${params.decision} recorded via mock governance desk.`,
    timestamp: 'Just now (Simulated)',
    scheduledNextReviewDate: params.scheduledNextReviewDate,
  };
}
