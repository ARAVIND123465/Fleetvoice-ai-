import { useMemo } from 'react';
import { BarChart3, ClipboardCheck, Megaphone, PhoneCall } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useConversationFilters } from '@/hooks';
import { buildConversationsCsv, triggerCsvDownload } from '@/services/mockConversation.service';
import { useConversationsStore } from '@/stores/conversations.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { ConversationFilters } from '@/components/conversations/history/ConversationFilters';
import { ConversationHistoryTable } from '@/components/conversations/history/ConversationHistoryTable';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { buttonVariants } from '@/components/ui/buttonVariants';
import { cn } from '@/lib/utils';

export default function ConversationHistoryPage(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const allCalls = useConversationsStore((s) => s.calls);

  const workspaceCalls = useMemo(
    () => allCalls.filter((c) => c.workspaceId === activeWorkspace.id),
    [allCalls, activeWorkspace.id],
  );

  const filters = useConversationFilters(workspaceCalls);

  const handleCsvExport = (): void => {
    const csv = buildConversationsCsv(filters.filteredCalls);
    triggerCsvDownload(csv, `${activeWorkspace.workspaceSlug}-conversations-demo.csv`);
  };

  return (
    <PageContainer className="max-w-[1400px]">
      <PageHeader
        eyebrow={`Voice Intelligence · ${activeWorkspace.workspaceName}`}
        title="Conversation History"
        description="Searchable archive of simulated multilingual conversations, AI outcomes, tool timelines, and quality assessments."
        badgeLabel="Simulated Records"
        badgeTone="powder"
        actions={
          <>
            <Link
              to="/app/live-calls"
              className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'gap-1.5')}
            >
              <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
              Live Calls
            </Link>
            <Link
              to="/app/conversations/quality-review"
              className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'gap-1.5')}
            >
              <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Quality Review
            </Link>
            <Link
              to="/app/conversations/campaigns"
              className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'gap-1.5')}
            >
              <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
              Campaigns
            </Link>
            <Link to="/app/conversations/analytics" className="btn-primary gap-1.5 text-xs">
              <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
              Analytics
            </Link>
          </>
        }
      />

      <ConversationFilters
        query={filters.query}
        dateFilter={filters.dateFilter}
        agentFilter={filters.agentFilter}
        languageFilter={filters.languageFilter}
        directionFilter={filters.directionFilter}
        statusFilter={filters.statusFilter}
        outcomeFilter={filters.outcomeFilter}
        uniqueAgents={filters.uniqueAgents}
        onQueryChange={filters.setQuery}
        onDateChange={filters.setDateFilter}
        onAgentChange={filters.setAgentFilter}
        onLanguageChange={filters.setLanguageFilter}
        onDirectionChange={filters.setDirectionFilter}
        onStatusChange={filters.setStatusFilter}
        onOutcomeChange={filters.setOutcomeFilter}
        onExportCsv={handleCsvExport}
      />

      <ConversationHistoryTable
        calls={filters.filteredCalls}
        page={filters.page}
        onPageChange={filters.setPage}
        onToggleSort={filters.toggleSort}
        onResetFilters={filters.resetFilters}
      />
    </PageContainer>
  );
}
