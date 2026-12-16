import { Trash2 } from 'lucide-react';
import type { TeamInvitation } from '@/types/onboarding.types';
import { Badge } from '@/components/ui/badge';

interface TeamInvitationRowProps {
  invitation: TeamInvitation;
  onRemove: (id: string) => void;
}

export function TeamInvitationRow({ invitation, onRemove }: TeamInvitationRowProps): JSX.Element {
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-navy/15 bg-surface px-4 py-3">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <strong className="text-sm font-semibold text-navy">{invitation.email}</strong>
          <Badge>Simulated</Badge>
        </div>
        <p className="mt-0.5 text-xs text-navy-muted">
          {invitation.fullName ? `${invitation.fullName} · ` : ''}
          {invitation.role}
        </p>
      </div>

      <button
        type="button"
        onClick={() => onRemove(invitation.id)}
        aria-label={`Remove invitation for ${invitation.email}`}
        className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-navy/15 bg-frost text-navy transition-colors hover:bg-coral-soft hover:text-coral-ink"
      >
        <Trash2 className="h-4 w-4" aria-hidden="true" />
      </button>
    </li>
  );
}
