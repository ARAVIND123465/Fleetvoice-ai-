import { Hand } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { RealtimeConversationState } from '../types/realtime.types';

interface InterruptButtonProps {
  state: RealtimeConversationState;
  onInterrupt: () => void;
}

export function InterruptButton({ state, onInterrupt }: InterruptButtonProps): JSX.Element {
  const canInterrupt = state === 'processing' || state === 'assistant_speaking';

  return (
    <button
      type="button"
      disabled={!canInterrupt}
      onClick={onInterrupt}
      aria-label="Interrupt AI response and resume listening"
      className={cn(
        'inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl px-4 text-xs font-bold transition-colors',
        canInterrupt
          ? 'bg-coral text-navy shadow-md hover:bg-coral-deep hover:text-frost'
          : 'cursor-not-allowed border border-frost/20 bg-surface/5 text-powder/50',
      )}
    >
      <Hand className="h-4 w-4" aria-hidden="true" />
      <span>Interrupt AI</span>
    </button>
  );
}
