import { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { mockOnboardingService, type SlugCheckResult } from '@/services/mockOnboarding.service';
import { cn } from '@/lib/utils';

interface WorkspaceSlugInputProps {
  value: string;
  onChange: (nextSlug: string) => void;
  onCustomize: () => void;
  error?: string;
}

export function WorkspaceSlugInput({
  value,
  onChange,
  onCustomize,
  error,
}: WorkspaceSlugInputProps): JSX.Element {
  const [availability, setAvailability] = useState<SlugCheckResult | null>(null);

  useEffect(() => {
    let active = true;
    const trimmed = value.trim();
    if (!trimmed) {
      setAvailability(null);
      return;
    }

    const timer = window.setTimeout(() => {
      void mockOnboardingService.checkSlugAvailability(trimmed).then((result) => {
        if (active) setAvailability(result);
      });
    }, 180);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [value]);

  return (
    <div>
      <label htmlFor="workspace-slug" className="block text-sm font-semibold text-navy">
        Workspace URL slug
      </label>
      <div className="mt-1.5 flex overflow-hidden rounded-xl border border-navy/20 bg-surface focus-within:ring-2 focus-within:ring-coral">
        <span className="inline-flex items-center border-r border-navy/15 bg-frost px-3 text-xs font-semibold text-navy-muted">
          app.fleetvoice.ai/
        </span>
        <input
          id="workspace-slug"
          type="text"
          value={value}
          onChange={(e) => {
            onCustomize();
            onChange(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''));
          }}
          placeholder="your-fleet-slug"
          aria-invalid={Boolean(error) || (availability ? !availability.available : false)}
          className="min-h-[44px] w-full bg-surface px-3 py-2 text-sm text-navy outline-none"
        />
      </div>

      {error ? (
        <p role="alert" className="mt-1.5 text-xs font-semibold text-coral-deep">
          {error}
        </p>
      ) : availability ? (
        <p
          aria-live="polite"
          className={cn(
            'mt-1.5 flex items-center gap-1.5 text-xs font-semibold',
            availability.available ? 'text-success' : 'text-coral-deep',
          )}
        >
          {availability.available ? (
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          )}
          <span>{availability.reason}</span>
        </p>
      ) : (
        <p className="mt-1.5 text-xs text-navy-muted">
          Auto-generated from your company name. Simulated availability check.
        </p>
      )}
    </div>
  );
}
