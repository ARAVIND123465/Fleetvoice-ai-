import { cn } from '@/lib/utils';

export type AgentEditorTabId =
  | 'general'
  | 'voice'
  | 'instructions'
  | 'model'
  | 'tools'
  | 'knowledge'
  | 'call-settings'
  | 'safety'
  | 'versions'
  | 'analytics';

const AGENT_EDITOR_TABS: ReadonlyArray<{ id: AgentEditorTabId; label: string }> = [
  { id: 'general', label: 'General' },
  { id: 'voice', label: 'Voice and Language' },
  { id: 'instructions', label: 'Instructions' },
  { id: 'model', label: 'AI Model' },
  { id: 'tools', label: 'Business Tools' },
  { id: 'knowledge', label: 'Knowledge Base' },
  { id: 'call-settings', label: 'Call Settings' },
  { id: 'safety', label: 'Safety and Escalation' },
  { id: 'versions', label: 'Versions' },
  { id: 'analytics', label: 'Analytics' },
];

interface AgentConfigurationTabsProps {
  activeTab: AgentEditorTabId;
  onSelectTab: (tab: AgentEditorTabId) => void;
}

export function AgentConfigurationTabs({
  activeTab,
  onSelectTab,
}: AgentConfigurationTabsProps): JSX.Element {
  return (
    <div
      role="tablist"
      aria-label="Agent configuration sections"
      className="flex flex-wrap gap-1.5 border-b border-navy/10 pb-3"
    >
      {AGENT_EDITOR_TABS.map((tab) => {
        const selected = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onSelectTab(tab.id)}
            className={cn(
              'min-h-[34px] rounded-full border px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral',
              selected
                ? 'border-navy bg-navy text-frost'
                : 'border-navy/15 bg-frost/80 text-navy-muted hover:text-navy',
            )}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
