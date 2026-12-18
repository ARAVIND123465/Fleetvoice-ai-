import { addEdge, EdgeChangeset, NodeChangeset, type Connection } from '@xyflow/react';
import { create } from 'zustand';
import { validateWorkflowGraph } from '@/services/workflowValidation.service';
import type { Workflow, WorkflowValidationResult } from '@/types/workflow.types';
import type {
  NodeCatalogItem,
  WorkflowEdge,
  WorkflowNode,
  WorkflowNodeData,
} from '@/types/workflowNode.types';

interface EditorSnapshot {
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
}

function cloneSnap(
  nodes: ReadonlyArray<WorkflowNode>,
  edges: ReadonlyArray<WorkflowEdge>,
): EditorSnapshot {
  return {
    nodes: nodes.map((n) => ({
      ...n,
      position: { ...n.position },
      data: {
        ...n.data,
        config: {
          ...n.data.config,
          conditions: n.data.config.conditions?.map((c) => ({ ...c })),
          inputMappings: n.data.config.inputMappings?.map((m) => ({ ...m })),
        },
      },
    })),
    edges: edges.map((e) => ({ ...e })),
  };
}

export interface WorkflowEditorStoreState {
  workflowId: string | null;
  draftName: string;
  draftDescription: string;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  selectedNodeId: string | null;
  selectedNodeIds: string[];
  clipboardNodes: WorkflowNode[];
  pastHistory: EditorSnapshot[];
  futureHistory: EditorSnapshot[];
  dirty: boolean;
  fullscreen: boolean;
  debugPanelOpen: boolean;
  validation: WorkflowValidationResult | null;

  loadWorkflowIntoEditor: (workflow: Workflow) => void;
  setDraftMeta: (name: string, description: string) => void;

  onNodesChange: (changes: NodeChangeset<WorkflowNode>) => void;
  onEdgesChange: (changes: EdgeChangeset<WorkflowEdge>) => void;
  onConnect: (connection: Connection) => void;

  addNodeFromCatalog: (item: NodeCatalogItem, position?: { x: number; y: number }) => WorkflowNode;
  selectNode: (nodeId: string | null) => void;
  deleteSelectedNodes: () => void;
  deleteNodeById: (nodeId: string) => void;
  duplicateSelectedNodes: () => void;
  copySelectedNodes: () => void;
  pasteClipboardNodes: () => void;
  autoLayoutNodes: () => void;

  updateNodeData: (nodeId: string, patch: Partial<WorkflowNodeData>) => void;

  undo: () => void;
  redo: () => void;
  runValidation: (
    workflowMeta?: Pick<Workflow, 'id' | 'configuration'>,
  ) => WorkflowValidationResult;
  markSaved: () => void;
  toggleFullscreen: () => void;
  toggleDebugPanel: () => void;
  resetEditorStore: () => void;
}

export const useWorkflowEditorStore = create<WorkflowEditorStoreState>((set, get) => ({
  workflowId: null,
  draftName: '',
  draftDescription: '',
  nodes: [],
  edges: [],
  selectedNodeId: null,
  selectedNodeIds: [],
  clipboardNodes: [],
  pastHistory: [],
  futureHistory: [],
  dirty: false,
  fullscreen: false,
  debugPanelOpen: true,
  validation: null,

  loadWorkflowIntoEditor: (workflow) => {
    const snap = cloneSnap(workflow.nodes, workflow.edges);
    set({
      workflowId: workflow.id,
      draftName: workflow.name,
      draftDescription: workflow.description,
      nodes: snap.nodes,
      edges: snap.edges,
      selectedNodeId: snap.nodes[0]?.id ?? null,
      selectedNodeIds: [],
      pastHistory: [],
      futureHistory: [],
      dirty: false,
      validation: validateWorkflowGraph({
        workflow,
        nodes: snap.nodes,
        edges: snap.edges,
      }),
    });
  },

  setDraftMeta: (draftName, draftDescription) => set({ draftName, draftDescription, dirty: true }),

  onNodesChange: (changes) => {
    const changeList = changes.toArray();
    const hasStructural = changeList.some((c) => c.type === 'remove' || c.type === 'add');
    set((state) => {
      const nextNodes = changes.applyTo(state.nodes);
      const selected = nextNodes
        .filter((n: WorkflowNode & { selected?: boolean }) => n.selected)
        .map((n: WorkflowNode) => n.id);
      const past = hasStructural
        ? [...state.pastHistory.slice(-24), cloneSnap(state.nodes, state.edges)]
        : state.pastHistory;
      return {
        nodes: nextNodes,
        selectedNodeIds: selected,
        selectedNodeId: selected[0] ?? state.selectedNodeId,
        pastHistory: past,
        futureHistory: hasStructural ? [] : state.futureHistory,
        dirty: state.dirty || changeList.some((c) => c.type !== 'select'),
      };
    });
  },

  onEdgesChange: (changes) => {
    const changeList = changes.toArray();
    set((state) => ({
      edges: changes.applyTo(state.edges),
      dirty: state.dirty || changeList.some((c) => c.type !== 'select'),
    }));
  },

  onConnect: (connection) => {
    set((state) => {
      const past = [...state.pastHistory.slice(-24), cloneSnap(state.nodes, state.edges)];
      const nextEdges = addEdge(
        {
          ...connection,
          id: `edge-${Date.now().toString().slice(-4)}`,
          animated: true,
        },
        state.edges,
      );
      return {
        edges: nextEdges,
        pastHistory: past,
        futureHistory: [],
        dirty: true,
      };
    });
  },

  addNodeFromCatalog: (item, position) => {
    const id = `node-${Date.now().toString().slice(-4)}-${Math.floor(Math.random() * 99)}`;
    const count = get().nodes.length;
    const pos = position ?? {
      x: 120 + (count % 4) * 260,
      y: 100 + Math.floor(count / 4) * 140,
    };

    const newNode: WorkflowNode = {
      id,
      type: item.nodeKind,
      position: pos,
      data: {
        label: item.name,
        subtitle: item.category,
        category: item.category,
        nodeKind: item.nodeKind,
        config: {
          ...item.defaultConfig,
          conditions: item.defaultConfig.conditions?.map((c) => ({ ...c })),
          inputMappings: item.defaultConfig.inputMappings?.map((m) => ({ ...m })),
        },
        requiredPermissions: item.requiredPermissions ? [...item.requiredPermissions] : undefined,
        outputPreviewJson: item.defaultOutputJson,
      },
    };

    set((state) => ({
      pastHistory: [...state.pastHistory.slice(-24), cloneSnap(state.nodes, state.edges)],
      futureHistory: [],
      nodes: [...state.nodes, newNode],
      selectedNodeId: newNode.id,
      selectedNodeIds: [newNode.id],
      dirty: true,
    }));

    return newNode;
  },

  selectNode: (nodeId) => set({ selectedNodeId: nodeId, selectedNodeIds: nodeId ? [nodeId] : [] }),

  deleteNodeById: (nodeId) => {
    set((state) => {
      const nextNodes = state.nodes.filter((n) => n.id !== nodeId);
      const nextEdges = state.edges.filter((e) => e.source !== nodeId && e.target !== nodeId);
      return {
        pastHistory: [...state.pastHistory.slice(-24), cloneSnap(state.nodes, state.edges)],
        futureHistory: [],
        nodes: nextNodes,
        edges: nextEdges,
        selectedNodeId:
          state.selectedNodeId === nodeId ? (nextNodes[0]?.id ?? null) : state.selectedNodeId,
        selectedNodeIds: state.selectedNodeIds.filter((id) => id !== nodeId),
        dirty: true,
      };
    });
  },

  deleteSelectedNodes: () => {
    const { selectedNodeIds, selectedNodeId } = get();
    const toRemove = new Set(
      selectedNodeIds.length > 0 ? selectedNodeIds : selectedNodeId ? [selectedNodeId] : [],
    );
    if (toRemove.size === 0) return;

    set((state) => {
      const nextNodes = state.nodes.filter((n) => !toRemove.has(n.id));
      const nextEdges = state.edges.filter(
        (e) => !toRemove.has(e.source) && !toRemove.has(e.target),
      );
      return {
        pastHistory: [...state.pastHistory.slice(-24), cloneSnap(state.nodes, state.edges)],
        futureHistory: [],
        nodes: nextNodes,
        edges: nextEdges,
        selectedNodeId: nextNodes[0]?.id ?? null,
        selectedNodeIds: [],
        dirty: true,
      };
    });
  },

  duplicateSelectedNodes: () => {
    const { nodes, selectedNodeIds, selectedNodeId } = get();
    const ids =
      selectedNodeIds.length > 0 ? selectedNodeIds : selectedNodeId ? [selectedNodeId] : [];
    const targets = nodes.filter((n) => ids.includes(n.id));
    if (targets.length === 0) return;

    const dupes: WorkflowNode[] = targets.map((t, idx) => ({
      ...cloneSnap([t], []).nodes[0],
      id: `${t.id}-copy-${Date.now().toString().slice(-3)}-${idx}`,
      position: { x: t.position.x + 45, y: t.position.y + 45 },
      data: {
        ...cloneSnap([t], []).nodes[0].data,
        label: `${t.data.label} (Copy)`,
      },
    }));

    set((state) => ({
      pastHistory: [...state.pastHistory.slice(-24), cloneSnap(state.nodes, state.edges)],
      futureHistory: [],
      nodes: [...state.nodes, ...dupes],
      selectedNodeId: dupes[0].id,
      selectedNodeIds: dupes.map((d) => d.id),
      dirty: true,
    }));
  },

  copySelectedNodes: () => {
    const { nodes, selectedNodeIds, selectedNodeId } = get();
    const ids =
      selectedNodeIds.length > 0 ? selectedNodeIds : selectedNodeId ? [selectedNodeId] : [];
    const targets = nodes.filter((n) => ids.includes(n.id));
    if (targets.length === 0) return;
    set({ clipboardNodes: cloneSnap(targets, []).nodes });
  },

  pasteClipboardNodes: () => {
    const { clipboardNodes } = get();
    if (clipboardNodes.length === 0) return;

    const pasted: WorkflowNode[] = clipboardNodes.map((t, idx) => ({
      ...cloneSnap([t], []).nodes[0],
      id: `${t.id}-paste-${Date.now().toString().slice(-3)}-${idx}`,
      position: { x: t.position.x + 60, y: t.position.y + 60 },
      data: {
        ...cloneSnap([t], []).nodes[0].data,
        label: `${t.data.label} (Pasted)`,
      },
    }));

    set((state) => ({
      pastHistory: [...state.pastHistory.slice(-24), cloneSnap(state.nodes, state.edges)],
      futureHistory: [],
      nodes: [...state.nodes, ...pasted],
      selectedNodeId: pasted[0].id,
      selectedNodeIds: pasted.map((p) => p.id),
      dirty: true,
    }));
  },

  autoLayoutNodes: () => {
    set((state) => {
      const past = [...state.pastHistory.slice(-24), cloneSnap(state.nodes, state.edges)];
      const arranged = state.nodes.map((n, index) => ({
        ...n,
        position: {
          x: 60 + (index % 5) * 280,
          y: 80 + Math.floor(index / 5) * 180,
        },
      }));
      return { nodes: arranged, pastHistory: past, futureHistory: [], dirty: true };
    });
  },

  updateNodeData: (nodeId, patch) => {
    set((state) => ({
      pastHistory: [...state.pastHistory.slice(-24), cloneSnap(state.nodes, state.edges)],
      futureHistory: [],
      nodes: state.nodes.map((n) =>
        n.id === nodeId
          ? {
              ...n,
              data: {
                ...n.data,
                ...patch,
                config: patch.config ? { ...n.data.config, ...patch.config } : n.data.config,
              },
            }
          : n,
      ),
      dirty: true,
    }));
  },

  undo: () => {
    const { pastHistory, nodes, edges, futureHistory } = get();
    if (pastHistory.length === 0) return;
    const previous = pastHistory[pastHistory.length - 1];
    set({
      nodes: previous.nodes,
      edges: previous.edges,
      pastHistory: pastHistory.slice(0, -1),
      futureHistory: [cloneSnap(nodes, edges), ...futureHistory],
      dirty: true,
    });
  },

  redo: () => {
    const { pastHistory, nodes, edges, futureHistory } = get();
    if (futureHistory.length === 0) return;
    const next = futureHistory[0];
    set({
      nodes: next.nodes,
      edges: next.edges,
      pastHistory: [...pastHistory, cloneSnap(nodes, edges)],
      futureHistory: futureHistory.slice(1),
      dirty: true,
    });
  },

  runValidation: (workflowMeta) => {
    const { nodes, edges } = get();
    const res = validateWorkflowGraph({ workflow: workflowMeta, nodes, edges });
    set({ validation: res });
    return res;
  },

  markSaved: () => set({ dirty: false }),
  toggleFullscreen: () => set((state) => ({ fullscreen: !state.fullscreen })),
  toggleDebugPanel: () => set((state) => ({ debugPanelOpen: !state.debugPanelOpen })),

  resetEditorStore: () =>
    set({
      workflowId: null,
      draftName: '',
      draftDescription: '',
      nodes: [],
      edges: [],
      selectedNodeId: null,
      selectedNodeIds: [],
      clipboardNodes: [],
      pastHistory: [],
      futureHistory: [],
      dirty: false,
      fullscreen: false,
      debugPanelOpen: true,
      validation: null,
    }),
}));
