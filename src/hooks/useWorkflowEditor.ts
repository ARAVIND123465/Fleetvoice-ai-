import { useEffect, useMemo } from 'react';
import { useWorkflowEditorStore } from '@/stores/workflowEditor.store';
import { useWorkflowsStore } from '@/stores/workflows.store';
import { useWorkspaceStore } from '@/stores/workspace.store';

export function useWorkflowEditor(workflowId: string | undefined) {
  const activeWorkspace = useWorkspaceStore((s) => s.getActiveWorkspace());
  const allWorkflows = useWorkflowsStore((s) => s.workflows);
  const editorWorkflowId = useWorkflowEditorStore((s) => s.workflowId);
  const loadWorkflowIntoEditor = useWorkflowEditorStore((s) => s.loadWorkflowIntoEditor);

  const workflow = useMemo(
    () => allWorkflows.find((w) => w.id === workflowId && w.workspaceId === activeWorkspace.id),
    [allWorkflows, workflowId, activeWorkspace.id],
  );

  useEffect(() => {
    if (workflow && editorWorkflowId !== workflow.id) {
      loadWorkflowIntoEditor(workflow);
    }
  }, [workflow, editorWorkflowId, loadWorkflowIntoEditor]);

  return { workflow, activeWorkspace };
}
