import { FileCode2 } from 'lucide-react';
import type { MCPResource } from '@/types/mcp.types';
import { EmptyState } from '@/components/shared/EmptyState';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function MCPResourceViewer({
  resources,
}: {
  resources: ReadonlyArray<MCPResource>;
}): JSX.Element {
  if (resources.length === 0) {
    return (
      <EmptyState
        title="No bundled MCP resources registered"
        description="Resources expose read-only operational SOP and depot directory previews without live remote downloads."
      />
    );
  }

  return (
    <div className="space-y-3 text-xs">
      {resources.map((res) => (
        <article key={res.id} className="fv-card space-y-2 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileCode2 className="h-4 w-4 text-coral-deep" aria-hidden="true" />
              <strong className="font-display text-base font-semibold text-navy">{res.name}</strong>
            </div>
            <div className="flex items-center gap-1.5">
              <StatusBadge tone="powder">{res.mimeType}</StatusBadge>
              <StatusBadge tone="success">{res.accessPreference}</StatusBadge>
            </div>
          </div>
          <p className="font-mono text-[11px] text-navy-muted">{res.uriPlaceholder}</p>
          <p className="text-navy">{res.description}</p>
          <pre className="rounded-xl border border-navy/10 bg-frost/75 p-3 font-mono text-[11px] text-navy">
            {res.examplePreviewText}
          </pre>
        </article>
      ))}
    </div>
  );
}
