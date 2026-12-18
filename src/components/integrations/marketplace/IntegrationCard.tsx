import { ArrowRight, KeyRound, Plug } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Integration } from '@/types/integration.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface IntegrationCardProps {
  integration: Integration;
  isConnectedInWorkspace: boolean;
}

export function IntegrationCard({
  integration,
  isConnectedInWorkspace,
}: IntegrationCardProps): JSX.Element {
  return (
    <article className="fv-card flex flex-col justify-between gap-4 p-5 text-xs">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-powder-soft font-mono text-[11px] font-extrabold text-navy">
              {integration.shortTag}
            </span>
            <div>
              <Link
                to={`/app/integrations/catalog/${integration.id}`}
                className="font-display text-base font-semibold text-navy hover:text-coral-deep"
              >
                {integration.name}
              </Link>
              <span className="block text-[11px] text-navy-muted">{integration.category}</span>
            </div>
          </div>

          <StatusBadge
            tone={
              isConnectedInWorkspace
                ? 'success'
                : integration.availability === 'Simulated Ready'
                  ? 'powder'
                  : 'coral'
            }
          >
            {isConnectedInWorkspace ? 'Simulated Connected' : integration.availability}
          </StatusBadge>
        </div>

        <p className="leading-relaxed text-navy-muted">{integration.description}</p>

        <div className="flex flex-wrap gap-1">
          {integration.plannedActions.slice(0, 3).map((act) => (
            <span
              key={act}
              className="rounded-lg border border-navy/10 bg-frost/80 px-2 py-0.5 text-[10px] font-semibold text-navy"
            >
              {act}
            </span>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-navy/10 pt-3">
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-navy-muted">
          <KeyRound className="h-3 w-3" aria-hidden="true" />
          {integration.defaultAuthMethod}
        </span>

        <div className="flex items-center gap-1.5">
          <Link
            to={`/app/integrations/catalog/${integration.id}`}
            className="inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-navy px-3 font-semibold text-frost hover:bg-navy-mid"
          >
            <Plug className="h-3 w-3" aria-hidden="true" />
            {isConnectedInWorkspace ? 'Inspect & Add' : 'Configure Preview'}
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
