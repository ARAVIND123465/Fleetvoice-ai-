import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MultiSelectFieldProps<T extends string> {
  label: string;
  options: ReadonlyArray<T>;
  selected: ReadonlyArray<T>;
  onChange: (next: T[]) => void;
  error?: string;
}

export function MultiSelectField<T extends string>({
  label,
  options,
  selected,
  onChange,
  error,
}: MultiSelectFieldProps<T>): JSX.Element {
  const toggleOption = (option: T): void => {
    if (selected.includes(option)) {
      onChange(selected.filter((item) => item !== option));
    } else {
      onChange([...selected, option]);
    }
  };

  return (
    <div>
      <span className="block text-sm font-semibold text-navy">{label}</span>
      <div role="group" aria-label={label} className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {options.map((option) => {
          const isChecked = selected.includes(option);
          return (
            <button
              key={option}
              type="button"
              role="checkbox"
              aria-checked={isChecked}
              onClick={() => toggleOption(option)}
              className={cn(
                'flex min-h-[44px] items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-sm font-medium transition-colors',
                isChecked
                  ? 'border-navy bg-powder-soft/75 text-navy'
                  : 'border-navy/15 bg-surface text-navy-muted hover:bg-frost hover:text-navy',
              )}
            >
              <span>{option}</span>
              <span
                aria-hidden="true"
                className={cn(
                  'grid h-5 w-5 shrink-0 place-items-center rounded border-[1.5px]',
                  isChecked
                    ? 'border-navy bg-navy text-frost'
                    : 'border-navy/25 bg-surface text-transparent',
                )}
              >
                <Check className="h-3 w-3" />
              </span>
            </button>
          );
        })}
      </div>
      {error ? (
        <p role="alert" className="mt-1.5 text-xs font-semibold text-coral-deep">
          {error}
        </p>
      ) : null}
    </div>
  );
}
