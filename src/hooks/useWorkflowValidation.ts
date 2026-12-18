import { useMemo } from 'react';
import { validateWorkflowGraph } from '@/services/workflowValidation.service';
import { useWorkflowEditorStore } from '@/stores/workflowEditor.store';
import type { Workflow } from '@/types/workflow.types';

export function useWorkflowValidation(workflow: Workflow | undefined) {
  const nodes = useWorkflowEditorStore((s) => s.nodes);
  const edges = useWorkflowEditorStore((s) => s.edges);

  return useMemo(() => validateWorkflowGraph({ workflow, nodes, edges }), [workflow, nodes, edges]);
}
