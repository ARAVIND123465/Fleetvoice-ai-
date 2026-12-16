import { useMemo, useState } from 'react';
import { BookTemplate, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth.store';
import { useVoiceAgentsStore } from '@/stores/voiceAgents.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { validateAgentForPublish } from '@/schemas/voiceAgent.schema';
import type { VoiceLanguage } from '@/types/onboarding.types';
import type { AgentCategory, AgentStatus, VoiceAgent } from '@/types/voiceAgent.types';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { buttonVariants } from '@/components/ui/buttonVariants';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { AgentCard } from '@/components/voice-agents/management/AgentCard';
import { AgentFilters } from '@/components/voice-agents/management/AgentFilters';
import { AgentTable } from '@/components/voice-agents/management/AgentTable';
import { PublishConfirmationDialog } from '@/components/voice-agents/versions/PublishConfirmationDialog';
import { cn } from '@/lib/utils';

const PAGE_SIZE = 6;

export default function AgentListPage(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const operatorName = useAuthStore((s) => s.user.fullName);

  const agents = useVoiceAgentsStore((s) => s.agents);
  const duplicateAgent = useVoiceAgentsStore((s) => s.duplicateAgent);
  const publishAgent = useVoiceAgentsStore((s) => s.publishAgent);
  const pauseAgent = useVoiceAgentsStore((s) => s.pauseAgent);
  const resumeAgent = useVoiceAgentsStore((s) => s.resumeAgent);
  const archiveAgent = useVoiceAgentsStore((s) => s.archiveAgent);
  const deleteDraftAgent = useVoiceAgentsStore((s) => s.deleteDraftAgent);

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | AgentStatus>('All');
  const [categoryFilter, setCategoryFilter] = useState<'All' | AgentCategory>('All');
  const [languageFilter, setLanguageFilter] = useState<'All' | VoiceLanguage>('All');
  const [sortBy, setSortBy] = useState<'name' | 'updated' | 'calls'>('updated');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [page, setPage] = useState(1);

  const [publishTarget, setPublishTarget] = useState<VoiceAgent | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    type: 'archive' | 'delete';
    agent: VoiceAgent;
  } | null>(null);

  const workspaceAgents = useMemo(
    () => agents.filter((a) => a.workspaceId === activeWorkspace.id),
    [agents, activeWorkspace.id],
  );

  const summary = useMemo(() => {
    return {
      total: workspaceAgents.length,
      published: workspaceAgents.filter((a) => a.status === 'Published').length,
      draft: workspaceAgents.filter((a) => a.status === 'Draft').length,
      paused: workspaceAgents.filter((a) => a.status === 'Paused').length,
      simulatedCalls: workspaceAgents.reduce((sum, a) => sum + a.simulatedConversationsCount, 0),
    };
  }, [workspaceAgents]);

  const filteredAgents = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = workspaceAgents.filter((agent) => {
      if (statusFilter !== 'All' && agent.status !== statusFilter) return false;
      if (categoryFilter !== 'All' && agent.category !== categoryFilter) return false;
      if (
        languageFilter !== 'All' &&
        !agent.config.voice.supportedLanguages.includes(languageFilter)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        agent.name.toLowerCase().includes(q) ||
        agent.description.toLowerCase().includes(q) ||
        agent.category.toLowerCase().includes(q)
      );
    });

    if (sortBy === 'name') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    if (sortBy === 'calls') {
      return [...list].sort(
        (a, b) => b.simulatedConversationsCount - a.simulatedConversationsCount,
      );
    }
    return list;
  }, [workspaceAgents, query, statusFilter, categoryFilter, languageFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredAgents.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pagedAgents = filteredAgents.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const publishErrors = publishTarget ? validateAgentForPublish(publishTarget).errors : [];

  return (
    <PageContainer className="max-w-[1340px]">
      <PageHeader
        eyebrow={`Voice Intelligence · ${activeWorkspace.workspaceName}`}
        title="Voice Agent Studio"
        description="Design, test, version, and simulate specialized multilingual logistics voice agents. All voice interactions and tool runs remain simulated."
        badgeLabel="Simulated Studio"
        badgeTone="coral"
        actions={
          <>
            <Link
              to="/app/voice-agents/templates"
              className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'gap-1.5')}
            >
              <BookTemplate className="h-4 w-4" aria-hidden="true" />
              Browse Templates
            </Link>
            <Link to="/app/voice-agents/create" className="btn-primary gap-1.5 text-xs">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create Agent
            </Link>
          </>
        }
      />

      {/* Summary Metrics */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-5">
        {[
          { label: 'Total Agents', value: summary.total },
          { label: 'Published Agents', value: summary.published },
          { label: 'Draft Agents', value: summary.draft },
          { label: 'Paused Agents', value: summary.paused },
          { label: 'Simulated Calls Handled', value: summary.simulatedCalls },
        ].map((metric) => (
          <div key={metric.label} className="fv-card p-4">
            <span className="block text-[11px] font-bold uppercase tracking-[0.06em] text-navy-muted">
              {metric.label}
            </span>
            <strong className="mt-1.5 block font-display text-2xl font-semibold text-navy">
              {metric.value}
            </strong>
          </div>
        ))}
      </div>

      <AgentFilters
        query={query}
        statusFilter={statusFilter}
        categoryFilter={categoryFilter}
        languageFilter={languageFilter}
        sortBy={sortBy}
        viewMode={viewMode}
        onQueryChange={(val) => {
          setQuery(val);
          setPage(1);
        }}
        onStatusChange={(val) => {
          setStatusFilter(val);
          setPage(1);
        }}
        onCategoryChange={(val) => {
          setCategoryFilter(val);
          setPage(1);
        }}
        onLanguageChange={(val) => {
          setLanguageFilter(val);
          setPage(1);
        }}
        onSortChange={setSortBy}
        onViewModeChange={setViewMode}
      />

      {pagedAgents.length === 0 ? (
        <EmptyState
          title="No voice agents match these filters"
          description="Clear search or filter criteria, or create a new agent from the template library."
          action={
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setStatusFilter('All');
                setCategoryFilter('All');
                setLanguageFilter('All');
              }}
              className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
            >
              Reset Studio Filters
            </button>
          }
        />
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {pagedAgents.map((agent) => (
            <AgentCard
              key={agent.id}
              agent={agent}
              onDuplicate={duplicateAgent}
              onPublishRequest={setPublishTarget}
              onTogglePause={(target) =>
                target.status === 'Paused' ? resumeAgent(target.id) : pauseAgent(target.id)
              }
              onArchiveRequest={(target) => setConfirmAction({ type: 'archive', agent: target })}
              onDeleteRequest={(target) => setConfirmAction({ type: 'delete', agent: target })}
            />
          ))}
        </div>
      ) : (
        <AgentTable
          agents={pagedAgents}
          onDuplicate={duplicateAgent}
          onPublishRequest={setPublishTarget}
          onArchiveRequest={(target) => setConfirmAction({ type: 'archive', agent: target })}
          onDeleteRequest={(target) => setConfirmAction({ type: 'delete', agent: target })}
        />
      )}

      {totalPages > 1 ? (
        <div className="flex items-center justify-between text-xs text-navy-muted">
          <span>
            Page {currentPage} of {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="min-h-[34px] rounded-xl border border-navy/15 bg-surface px-3 font-semibold text-navy disabled:opacity-45"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="min-h-[34px] rounded-xl border border-navy/15 bg-surface px-3 font-semibold text-navy disabled:opacity-45"
            >
              Next
            </button>
          </div>
        </div>
      ) : null}

      <PublishConfirmationDialog
        open={Boolean(publishTarget)}
        agentName={publishTarget?.name ?? ''}
        validationErrors={publishErrors}
        onCancel={() => setPublishTarget(null)}
        onConfirmPublish={(summaryNote) => {
          if (publishTarget && publishAgent(publishTarget.id, operatorName, summaryNote)) {
            setPublishTarget(null);
          }
        }}
      />

      <Dialog
        open={Boolean(confirmAction)}
        onOpenChange={(open) => (!open ? setConfirmAction(null) : undefined)}
      >
        <DialogContent className="max-w-[440px]">
          {confirmAction ? (
            <>
              <DialogTitle>
                {confirmAction.type === 'archive' ? 'Archive voice agent' : 'Delete draft agent'}
              </DialogTitle>
              <DialogDescription>
                {confirmAction.type === 'archive'
                  ? `Confirm archiving "${confirmAction.agent.name}" (simulated workspace state).`
                  : `Confirm permanently removing draft "${confirmAction.agent.name}" from local studio storage.`}
              </DialogDescription>
              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmAction(null)}
                  className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (confirmAction.type === 'archive') {
                      archiveAgent(confirmAction.agent.id);
                    } else {
                      deleteDraftAgent(confirmAction.agent.id);
                    }
                    setConfirmAction(null);
                  }}
                  className="inline-flex min-h-[36px] items-center rounded-xl bg-coral px-4 text-xs font-bold text-navy hover:bg-coral-deep hover:text-frost"
                >
                  Confirm {confirmAction.type === 'archive' ? 'Archive' : 'Delete'}
                </button>
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}
