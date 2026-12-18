import { useState } from 'react';
import { Bot, CheckCircle2, FlaskConical, Save } from 'lucide-react';
import { Link } from 'react-router-dom';
import { KNOWLEDGE_CATEGORIES, SUPPORTED_LANGUAGES } from '@/schemas/knowledgeBase.schema';
import type {
  AgentKnowledgeMapping,
  KnowledgeBase,
  KnowledgeCategory,
} from '@/types/knowledgeBase.types';
import type { VoiceLanguage } from '@/types/onboarding.types';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface AgentKnowledgeMappingPanelProps {
  agents: ReadonlyArray<{ id: string; name: string; status: string; workspaceId: string }>;
  knowledgeBases: ReadonlyArray<KnowledgeBase>;
  mappings: ReadonlyArray<AgentKnowledgeMapping>;
  initialSelectedAgentId?: string;
  onSaveMapping: (mapping: AgentKnowledgeMapping) => void;
}

export function AgentKnowledgeMappingPanel({
  agents,
  knowledgeBases,
  mappings,
  initialSelectedAgentId,
  onSaveMapping,
}: AgentKnowledgeMappingPanelProps): JSX.Element {
  const defaultAgent = agents.find((a) => a.id === initialSelectedAgentId) ?? agents[0];

  const [selectedAgentId, setSelectedAgentId] = useState<string>(defaultAgent?.id ?? '');
  const existing = mappings.find((m) => m.agentId === selectedAgentId);

  const [attachedKbIds, setAttachedKbIds] = useState<string[]>(
    existing?.attachedKnowledgeBaseIds ?? [],
  );
  const [permittedCategories, setPermittedCategories] = useState<KnowledgeCategory[]>(
    existing?.permittedCategories ?? ['Vehicle Breakdown Recovery'],
  );
  const [priority, setPriority] = useState<number>(existing?.retrievalPriority ?? 1);
  const [preferredLanguage, setPreferredLanguage] = useState<VoiceLanguage>(
    existing?.preferredLanguage ?? 'English',
  );
  const [requireCitations, setRequireCitations] = useState<boolean>(
    existing?.requireCitations ?? true,
  );
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  const handleAgentChange = (nextId: string) => {
    setSelectedAgentId(nextId);
    const nextMap = mappings.find((m) => m.agentId === nextId);
    setAttachedKbIds(nextMap?.attachedKnowledgeBaseIds ?? []);
    setPermittedCategories(nextMap?.permittedCategories ?? ['Company General Knowledge']);
    setPriority(nextMap?.retrievalPriority ?? 1);
    setPreferredLanguage(nextMap?.preferredLanguage ?? 'English');
    setRequireCitations(nextMap?.requireCitations ?? true);
    setSavedBanner(null);
  };

  const toggleKb = (kbId: string) => {
    setAttachedKbIds((prev) =>
      prev.includes(kbId) ? prev.filter((id) => id !== kbId) : [...prev, kbId],
    );
  };

  const toggleCat = (cat: KnowledgeCategory) => {
    setPermittedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat],
    );
  };

  const selectedAgent = agents.find((a) => a.id === selectedAgentId);

  const handleSave = () => {
    if (!selectedAgent) return;
    onSaveMapping({
      agentId: selectedAgent.id,
      workspaceId: selectedAgent.workspaceId,
      attachedKnowledgeBaseIds: attachedKbIds,
      retrievalPriority: priority,
      permittedCategories,
      preferredLanguage,
      requireCitations,
      publishedOnly: true,
    });
    setSavedBanner(
      `Saved knowledge access policy for ${selectedAgent.name} (Published-only enforced).`,
    );
  };

  return (
    <div className="fv-card space-y-5 p-6 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy/10 pb-3">
        <div className="flex items-center gap-2">
          <Bot className="h-4 w-4 text-coral-deep" aria-hidden="true" />
          <strong className="font-display text-lg font-semibold text-navy">
            Voice Agent Knowledge Mapping
          </strong>
        </div>
        <StatusBadge tone="success">Published-Only Agent Scope Enforced</StatusBadge>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <label className="space-y-1 font-semibold text-navy">
          <span>Select Voice Agent</span>
          <select
            aria-label="Select voice agent to configure knowledge access"
            value={selectedAgentId}
            onChange={(e) => handleAgentChange(e.target.value)}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          >
            {agents.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} ({a.status})
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Retrieval Priority Order (1–5)</span>
          <input
            type="number"
            min={1}
            max={5}
            value={priority}
            onChange={(e) => setPriority(Number(e.target.value) || 1)}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          />
        </label>

        <label className="space-y-1 font-semibold text-navy">
          <span>Preferred Response Language</span>
          <select
            value={preferredLanguage}
            onChange={(e) => setPreferredLanguage(e.target.value as VoiceLanguage)}
            className="w-full rounded-xl border border-navy/15 bg-frost/70 px-3 py-2 text-navy"
          >
            {SUPPORTED_LANGUAGES.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="space-y-2">
        <strong className="block text-navy">
          Attached Knowledge Bases ({attachedKbIds.length})
        </strong>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {knowledgeBases.map((kb) => {
            const attached = attachedKbIds.includes(kb.id);
            return (
              <label
                key={kb.id}
                className={`flex cursor-pointer items-start gap-2 rounded-xl border p-3 ${
                  attached ? 'border-navy bg-powder-soft/55' : 'border-navy/15 bg-frost/60'
                }`}
              >
                <input
                  type="checkbox"
                  checked={attached}
                  onChange={() => toggleKb(kb.id)}
                  className="mt-0.5 h-4 w-4 accent-coral"
                />
                <span>
                  <strong className="block text-navy">{kb.name}</strong>
                  <span className="text-[11px] text-navy-muted">{kb.category}</span>
                </span>
              </label>
            );
          })}
        </div>
      </div>

      <div className="space-y-2">
        <strong className="block text-navy">Permitted Document Categories</strong>
        <div className="flex flex-wrap gap-1.5">
          {KNOWLEDGE_CATEGORIES.map((cat) => {
            const allowed = permittedCategories.includes(cat);
            return (
              <button
                key={cat}
                type="button"
                onClick={() => toggleCat(cat)}
                className={`rounded-full border px-3 py-1 text-[11px] font-semibold ${
                  allowed
                    ? 'border-navy bg-navy text-frost'
                    : 'border-navy/15 bg-frost text-navy-muted'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      <label className="flex items-center gap-2 font-semibold text-navy">
        <input
          type="checkbox"
          checked={requireCitations}
          onChange={(e) => setRequireCitations(e.target.checked)}
          className="accent-coral"
        />
        Require SOP Citation Passages in Simulated Calls
      </label>

      {savedBanner ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-success/30 bg-success-soft px-3 py-2 font-semibold text-success"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{savedBanner}</span>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-navy/10 pt-3">
        <Link
          to="/app/knowledge-base/playground"
          className="inline-flex items-center gap-1.5 rounded-xl border border-navy/15 bg-frost px-3 py-2 font-semibold text-navy hover:bg-powder-soft"
        >
          <FlaskConical className="h-3.5 w-3.5 text-coral-deep" aria-hidden="true" />
          Test Agent Retrieval in Playground
        </Link>
        <button
          type="button"
          onClick={handleSave}
          className="btn-primary inline-flex items-center gap-1.5 text-xs"
        >
          <Save className="h-3.5 w-3.5" aria-hidden="true" />
          Save Agent Mapping
        </button>
      </div>
    </div>
  );
}
