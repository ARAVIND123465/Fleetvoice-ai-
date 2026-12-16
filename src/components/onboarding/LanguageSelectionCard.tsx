import { Check } from 'lucide-react';
import type { VoiceLanguage } from '@/types/onboarding.types';
import { cn } from '@/lib/utils';

interface LanguageSelectionCardProps {
  language: VoiceLanguage;
  nativeLabel: string;
  regionNote: string;
  selected: boolean;
  isDefault: boolean;
  onToggle: () => void;
  onSetDefault: () => void;
}

export function LanguageSelectionCard({
  language,
  nativeLabel,
  regionNote,
  selected,
  isDefault,
  onToggle,
  onSetDefault,
}: LanguageSelectionCardProps): JSX.Element {
  return (
    <div
      className={cn(
        'flex flex-col justify-between rounded-2xl border p-4 transition-all',
        selected ? 'border-navy bg-powder-soft/45' : 'border-navy/15 bg-surface',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          role="checkbox"
          aria-checked={selected}
          onClick={onToggle}
          className="flex flex-1 items-start justify-between gap-3 text-left"
        >
          <div>
            <strong className="block font-display text-base font-semibold text-navy">
              {language}
            </strong>
            <span className="block text-xs font-semibold text-coral-deep">{nativeLabel}</span>
            <span className="mt-1 block text-xs text-navy-muted">{regionNote}</span>
          </div>
          <span
            aria-hidden="true"
            className={cn(
              'mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded border-[1.5px]',
              selected
                ? 'border-navy bg-navy text-frost'
                : 'border-navy/25 bg-surface text-transparent',
            )}
          >
            <Check className="h-3 w-3" />
          </span>
        </button>
      </div>

      {selected ? (
        <div className="mt-3 border-t border-navy/10 pt-2.5">
          <button
            type="button"
            aria-pressed={isDefault}
            onClick={onSetDefault}
            className={cn(
              'rounded-full px-3 py-1 text-xs font-semibold transition-colors',
              isDefault
                ? 'bg-navy text-frost'
                : 'border border-navy/20 bg-surface text-navy hover:bg-frost',
            )}
          >
            {isDefault ? 'Default language' : 'Set as default'}
          </button>
        </div>
      ) : null}
    </div>
  );
}
