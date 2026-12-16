import type { ConversationMessage } from '@/types/agentTest.types';
import { cn } from '@/lib/utils';

interface ConversationTranscriptProps {
  messages: ReadonlyArray<ConversationMessage>;
}

export function ConversationTranscript({ messages }: ConversationTranscriptProps): JSX.Element {
  if (messages.length === 0) {
    return (
      <div className="rounded-xl border border-frost/15 bg-surface/5 p-6 text-center text-xs text-powder">
        Start a predefined test scenario or type a simulated caller message below.
      </div>
    );
  }

  return (
    <div className="space-y-2.5" aria-live="polite" aria-label="Simulated conversation transcript">
      {messages.map((msg) => (
        <div
          key={msg.id}
          className={cn(
            'rounded-xl border p-3 text-xs',
            msg.speaker === 'Agent'
              ? 'border-frost/15 bg-surface/10 text-frost'
              : 'border-coral/35 bg-coral/15 text-frost',
          )}
        >
          <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider text-powder">
            <span>{msg.speaker}</span>
            <span>{msg.timestamp}</span>
          </div>
          <p className="mt-1 leading-relaxed">{msg.text}</p>
        </div>
      ))}
    </div>
  );
}
