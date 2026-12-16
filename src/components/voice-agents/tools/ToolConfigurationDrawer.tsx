import { useEffect, useState } from 'react';
import { Play, ShieldCheck } from 'lucide-react';
import {
  mockAgentTestingService,
  type SimulatedToolRunResponse,
} from '@/services/mockAgentTesting.service';
import type { BusinessTool } from '@/types/agentTool.types';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';

interface ToolConfigurationDrawerProps {
  tool: BusinessTool | null;
  enabled: boolean;
  onToggleEnable: (toolId: BusinessTool['id']) => void;
  onClose: () => void;
}

export function ToolConfigurationDrawer({
  tool,
  enabled,
  onToggleEnable,
  onClose,
}: ToolConfigurationDrawerProps): JSX.Element {
  const [inputJson, setInputJson] = useState<string>(tool?.sampleInputJson ?? '');
  const [runResult, setRunResult] = useState<SimulatedToolRunResponse | null>(null);

  useEffect(() => {
    if (tool) {
      setInputJson(tool.sampleInputJson);
      setRunResult(null);
    }
  }, [tool]);

  return (
    <Sheet open={Boolean(tool)} onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <SheetContent className="w-[min(500px,95vw)] overflow-y-auto">
        {tool ? (
          <div className="mt-2 space-y-5">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge tone={enabled ? 'success' : 'powder'}>
                  {enabled ? 'Enabled' : 'Disabled'}
                </StatusBadge>
                {tool.requiresApproval ? (
                  <StatusBadge tone="coral">Requires Human Approval</StatusBadge>
                ) : null}
              </div>
              <SheetTitle className="mt-2 font-mono text-xl">{tool.name}</SheetTitle>
              <SheetDescription>{tool.description}</SheetDescription>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-navy/10 bg-frost/70 p-3 text-xs">
              <div>
                <strong className="block text-navy">Permissions Required</strong>
                <span className="font-mono text-[11px] text-navy-muted">
                  {tool.permissions.join(', ')}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onToggleEnable(tool.id)}
                className="rounded-lg bg-navy px-3 py-1.5 text-xs font-semibold text-frost hover:bg-navy-mid"
              >
                {enabled ? 'Disable Tool' : 'Enable Tool'}
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <strong className="block text-[11px] uppercase tracking-wider text-navy-muted">
                  Input Schema
                </strong>
                <pre className="mt-1 overflow-x-auto rounded-xl border border-navy/10 bg-frost p-2.5 font-mono text-[11px] text-navy">
                  {tool.inputSchemaJson}
                </pre>
              </div>
              <div>
                <strong className="block text-[11px] uppercase tracking-wider text-navy-muted">
                  Output Schema
                </strong>
                <pre className="mt-1 overflow-x-auto rounded-xl border border-navy/10 bg-frost p-2.5 font-mono text-[11px] text-navy">
                  {tool.outputSchemaJson}
                </pre>
              </div>
            </div>

            <div className="space-y-3 rounded-2xl border border-navy/15 bg-frost/75 p-4 text-xs">
              <div className="flex items-center justify-between gap-2">
                <strong className="text-navy">Simulated Tool Runner (Fixture Only)</strong>
                <ShieldCheck className="h-4 w-4 text-navy-muted" aria-hidden="true" />
              </div>

              <div>
                <label htmlFor="tool-sim-json" className="block font-semibold text-navy-muted">
                  Example JSON Input
                </label>
                <textarea
                  id="tool-sim-json"
                  rows={4}
                  value={inputJson}
                  onChange={(e) => setInputJson(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-navy/15 bg-surface p-2.5 font-mono text-[11px] text-navy"
                />
              </div>

              <button
                type="button"
                onClick={() =>
                  setRunResult(
                    mockAgentTestingService.simulateSingleToolExecution(tool.id, inputJson),
                  )
                }
                className="btn-primary w-full gap-1.5 text-xs"
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                Run Simulated Tool Test
              </button>

              {runResult ? (
                <div className="space-y-2 rounded-xl border border-navy/10 bg-surface p-3">
                  <div className="flex items-center justify-between gap-2">
                    <StatusBadge
                      tone={
                        runResult.status === 'Failed' || runResult.status === 'Awaiting approval'
                          ? 'coral'
                          : 'success'
                      }
                    >
                      {runResult.status}
                    </StatusBadge>
                    <span className="font-mono text-[11px] text-navy-muted">
                      {runResult.durationMs}ms (Simulated)
                    </span>
                  </div>
                  <p className="text-[11px] text-navy-muted">{runResult.note}</p>
                  <pre className="overflow-x-auto rounded-lg bg-frost p-2 font-mono text-[11px] text-navy">
                    {runResult.outputJson}
                  </pre>
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
