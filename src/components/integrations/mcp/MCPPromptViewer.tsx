import { MessageSquareCode, ShieldAlert } from 'lucide-react';
import type { MCPPrompt } from '@/types/mcp.types';
import { EmptyState } from '@/components/shared/EmptyState';

export function MCPPromptViewer({ prompts }: { prompts: ReadonlyArray<MCPPrompt> }): JSX.Element {
  if (prompts.length === 0) {
    return (
      <EmptyState
        title="No bundled MCP prompt templates"
        description="External MCP prompts remain strictly preview fixtures and never override safety rules."
      />
    );
  }

  return (
    <div className="space-y-3 text-xs">
      {prompts.map((pr) => (
        <article key={pr.id} className="fv-card space-y-2.5 p-4">
          <div className="flex items-center gap-2">
            <MessageSquareCode className="h-4 w-4 text-coral-deep" aria-hidden="true" />
            <strong className="font-mono text-sm font-bold text-navy">{pr.name}</strong>
          </div>
          <div className="flex items-start gap-2 rounded-xl border border-coral-deep/35 bg-coral-soft/45 p-2.5 text-[11px] font-semibold text-coral-ink">
            <ShieldAlert
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-coral-deep"
              aria-hidden="true"
            />
            <span>{pr.untrustedExternalNotice}</span>
          </div>
          <p className="text-navy">{pr.description}</p>
          <div className="flex flex-wrap gap-2 text-[11px] text-navy-muted">
            <span>Required args: {pr.requiredArgs.join(', ') || 'None'}</span>
            <span>Optional args: {pr.optionalArgs.join(', ') || 'None'}</span>
          </div>
          <pre className="rounded-xl border border-navy/10 bg-frost/75 p-3 font-mono text-[11px] text-navy">
            {pr.examplePromptPreview}
          </pre>
        </article>
      ))}
    </div>
  );
}
