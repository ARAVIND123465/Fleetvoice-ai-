import { AlertTriangle, X } from 'lucide-react';
import type { VoiceErrorInfo } from '../types/voice.types';

interface VoiceErrorProps {
  error: VoiceErrorInfo | null;
  onDismiss?: () => void;
}

export function VoiceError({ error, onDismiss }: VoiceErrorProps): JSX.Element | null {
  if (!error) return null;

  return (
    <div
      role="alert"
      className="flex items-start justify-between gap-3 rounded-2xl border border-coral/40 bg-coral-soft/95 p-3.5 text-coral-ink shadow-sm"
    >
      <div className="flex items-start gap-2.5 text-xs">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-coral-deep" aria-hidden="true" />
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <strong className="font-bold text-navy">Voice Notice</strong>
            <span className="rounded bg-navy/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-navy">
              {error.code}
            </span>
          </div>
          <p className="mt-1 leading-relaxed text-navy">{error.message}</p>
        </div>
      </div>

      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss voice error notice"
          className="rounded-lg p-1 text-navy/70 hover:bg-navy/10 hover:text-navy"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}
