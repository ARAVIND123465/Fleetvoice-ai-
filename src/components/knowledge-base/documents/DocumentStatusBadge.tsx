import type { DocumentProcessingStatus, DocumentPublicationStatus } from '@/types/document.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function DocumentProcessingBadge({
  status,
}: {
  status: DocumentProcessingStatus;
}): JSX.Element {
  const tone = status === 'Failed' ? 'coral' : status === 'Ready' ? 'success' : 'powder';
  return <StatusBadge tone={tone}>{status}</StatusBadge>;
}

export function DocumentPublicationBadge({
  status,
}: {
  status: DocumentPublicationStatus;
}): JSX.Element {
  const tone =
    status === 'Published' || status === 'Approved'
      ? 'success'
      : status === 'Changes requested' || status === 'Archived'
        ? 'coral'
        : 'powder';
  return <StatusBadge tone={tone}>{status}</StatusBadge>;
}
