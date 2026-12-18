import { useMemo, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useIncidentsStore } from '@/stores/incidents.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import type { IncidentPlaybook } from '@/types/playbook.types';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { PlaybookCard } from '@/components/incidents/playbooks/PlaybookCard';
import { PlaybookEditor } from '@/components/incidents/playbooks/PlaybookEditor';

export default function IncidentPlaybooksPage(): JSX.Element {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const allPlaybooks = useIncidentsStore((s) => s.playbooks);
  const duplicatePlaybook = useIncidentsStore((s) => s.duplicatePlaybook);
  const updatePlaybook = useIncidentsStore((s) => s.updatePlaybook);

  const [editingPlaybook, setEditingPlaybook] = useState<IncidentPlaybook | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const visiblePlaybooks = useMemo(
    () => allPlaybooks.filter((pb) => pb.isTemplate || pb.workspaceId === activeWorkspace.id),
    [allPlaybooks, activeWorkspace.id],
  );

  return (
    <PageContainer className="max-w-[1360px] space-y-6">
      <PageHeader
        eyebrow={`${activeWorkspace.organizationName} · Standard Operating Playbooks`}
        title="Incident Playbook Library"
        description="Configure response procedures and checklists while preserving immutable safety verification and approval guardrails."
        badgeLabel="Safety Locks Active"
        badgeTone="coral"
        actions={
          <Link
            to="/app/incidents"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy hover:bg-powder-soft"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Command Center
          </Link>
        }
      />

      {notice ? (
        <div
          role="status"
          className="rounded-2xl border border-success/25 bg-success-soft px-4 py-3 text-xs font-semibold text-success"
        >
          {notice}
        </div>
      ) : null}

      {editingPlaybook ? (
        <PlaybookEditor
          playbook={editingPlaybook}
          onCancel={() => setEditingPlaybook(null)}
          onSave={(id, patch) => {
            updatePlaybook(id, patch);
            setEditingPlaybook(null);
            setNotice(
              `Saved playbook configuration "${patch.name}" with immutable safety locks preserved.`,
            );
          }}
        />
      ) : null}

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {visiblePlaybooks.map((pb) => (
          <PlaybookCard
            key={pb.id}
            playbook={pb}
            onDuplicate={(id) => {
              const copy = duplicatePlaybook(id, activeWorkspace.id);
              if (copy) {
                setNotice(`Created customizable workspace copy "${copy.name}".`);
              }
            }}
            onEdit={(item) => setEditingPlaybook(item)}
          />
        ))}
      </div>
    </PageContainer>
  );
}
