import { useState, type FormEvent } from 'react';
import { MessageSquarePlus } from 'lucide-react';
import { useAuthStore } from '@/stores/auth.store';
import { useConversationsStore } from '@/stores/conversations.store';
import type { ConversationNote } from '@/types/call.types';

interface ConversationNotesProps {
  callId: string;
  notes: ReadonlyArray<ConversationNote>;
}

export function ConversationNotes({ callId, notes }: ConversationNotesProps): JSX.Element {
  const user = useAuthStore((s) => s.user);
  const addInternalNote = useConversationsStore((s) => s.addInternalNote);
  const [draftNote, setDraftNote] = useState('');

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (!draftNote.trim()) return;
    addInternalNote(callId, user.fullName, user.role, draftNote);
    setDraftNote('');
  };

  return (
    <div className="space-y-4">
      <form onSubmit={handleSubmit} className="space-y-2">
        <label
          htmlFor="conv-internal-note"
          className="block text-xs font-bold uppercase tracking-[0.06em] text-navy-muted"
        >
          Add Internal Operator Note (Simulated)
        </label>
        <div className="flex flex-wrap gap-2">
          <input
            id="conv-internal-note"
            type="text"
            value={draftNote}
            onChange={(e) => setDraftNote(e.target.value)}
            placeholder="Record dispatcher observation, dock confirmation, or handoff note…"
            className="min-h-[38px] min-w-[220px] flex-1 rounded-xl border border-navy/15 bg-frost px-3 text-xs text-navy"
          />
          <button type="submit" className="btn-primary min-h-[38px] gap-1.5 px-3.5 py-2 text-xs">
            <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Note
          </button>
        </div>
      </form>

      {notes.length === 0 ? (
        <p className="rounded-xl border border-dashed border-navy/15 bg-frost/60 p-4 text-center text-xs text-navy-muted">
          No internal operator notes recorded yet for this simulated conversation.
        </p>
      ) : (
        <ul className="space-y-2">
          {notes.map((n) => (
            <li key={n.id} className="rounded-xl border border-navy/10 bg-frost/75 p-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <strong className="text-navy">
                  {n.author} ({n.role})
                </strong>
                <span className="text-navy-muted">{n.createdAt}</span>
              </div>
              <p className="mt-1 text-navy-muted">{n.content}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
