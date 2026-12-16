import { useState } from 'react';
import { SIMULATED_WORKFLOWS } from '@/data/productPages';
import { useDocumentTitle } from '@/hooks';
import { cn } from '@/lib/utils';
import { PageHero } from '@/components/common/PageHero';
import { Reveal } from '@/components/common/Reveal';
import { FinalCTA } from '@/components/FinalCTA';
import { Badge } from '@/components/ui/badge';

export default function WorkflowAutomationPage(): JSX.Element {
  useDocumentTitle('Workflow Automation');

  const [workflowId, setWorkflowId] = useState<string>(SIMULATED_WORKFLOWS[0].id);
  const activeWorkflow =
    SIMULATED_WORKFLOWS.find((w) => w.id === workflowId) ?? SIMULATED_WORKFLOWS[0];
  const [selectedNodeId, setSelectedNodeId] = useState<string>(activeWorkflow.nodes[0].id);

  const selectedNode =
    activeWorkflow.nodes.find((n) => n.id === selectedNodeId) ?? activeWorkflow.nodes[0];

  const handleSelectWorkflow = (nextId: string): void => {
    setWorkflowId(nextId);
    const next = SIMULATED_WORKFLOWS.find((w) => w.id === nextId) ?? SIMULATED_WORKFLOWS[0];
    setSelectedNodeId(next.nodes[0].id);
  };

  return (
    <>
      <PageHero
        eyebrow="Workflow Automation"
        badge="Simulated workflow viewer"
        titlePrefix="Automate dispatch decisions with built-in"
        titleHighlight="guardrails"
        description="Inspect how event triggers, voice calls, conditional branches, API updates, human approvals and retries execute in sequence."
        primaryAction={{ label: 'Explore Live Demo', to: '/demo' }}
      />

      <section className="dark-surface section-shell bg-grad-flow animate-grad-shift text-frost">
        <div className="mx-auto max-w-[1100px] px-5">
          <Reveal>
            <h2 className="heading-grad-light font-display text-[clamp(28px,4.5vw,48px)] font-semibold leading-[1.06] tracking-[-0.03em]">
              Inspect a simulated execution <span className="gradient-text-on-dark">graph</span>
            </h2>
          </Reveal>
          <p className="mb-6 mt-3 max-w-[580px] text-[17px] text-powder-soft">
            Choose a logistics workflow, then click any execution node to view its conditional rule
            and simulated output.
          </p>

          <div className="mb-6 flex flex-wrap gap-2" role="group" aria-label="Simulated workflows">
            {SIMULATED_WORKFLOWS.map((wf) => {
              const active = wf.id === activeWorkflow.id;
              return (
                <button
                  key={wf.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleSelectWorkflow(wf.id)}
                  className={cn(
                    'min-h-[44px] rounded-full border px-4 py-2 text-sm font-semibold transition-all',
                    active
                      ? 'border-coral bg-coral text-navy'
                      : 'border-frost/25 bg-surface/10 text-frost hover:bg-surface/20',
                  )}
                >
                  {wf.name}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.35fr_1fr]">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {activeWorkflow.nodes.map((node, idx) => {
                const selected = node.id === selectedNode.id;
                return (
                  <button
                    key={node.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setSelectedNodeId(node.id)}
                    className={cn(
                      'rounded-2xl border p-4 text-left transition-all',
                      selected
                        ? 'border-coral bg-surface text-navy shadow-xl'
                        : 'border-frost/20 bg-surface/10 text-frost hover:bg-surface/15',
                    )}
                  >
                    <span
                      className={cn(
                        'block text-[11px] font-bold uppercase tracking-[0.08em]',
                        selected ? 'text-coral-deep' : 'text-coral',
                      )}
                    >
                      0{idx + 1} · {node.stepType}
                    </span>
                    <strong className="mt-1 block font-display text-lg font-semibold">
                      {node.title}
                    </strong>
                  </button>
                );
              })}
            </div>

            <div className="fv-card flex flex-col justify-between text-navy" aria-live="polite">
              <div>
                <div className="flex items-center justify-between gap-2 border-b border-navy/10 pb-3">
                  <span className="text-xs font-bold uppercase tracking-[0.1em] text-navy-muted">
                    {selectedNode.stepType}
                  </span>
                  <Badge>Simulated</Badge>
                </div>
                <h3 className="mt-4 font-display text-2xl font-semibold text-navy">
                  {selectedNode.title}
                </h3>
                <p className="mt-2 text-sm text-navy-muted">{selectedNode.rule}</p>

                <div className="mt-5 rounded-xl border border-navy/15 bg-frost p-3.5 font-mono text-xs text-navy">
                  {selectedNode.outputPreview}
                </div>
              </div>
              <p className="mt-5 text-xs text-navy-muted">
                Static visual workflow preview; no backend orchestration engine is connected.
              </p>
            </div>
          </div>
        </div>
      </section>

      <FinalCTA />
    </>
  );
}
