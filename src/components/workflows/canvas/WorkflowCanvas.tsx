import { useCallback, useMemo, type DragEvent } from 'react';
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Connection,
  type EdgeChangeset,
  type NodeChangeset,
  type NodeProps,
  type NodeTypes,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { LayoutGrid, Trash2 } from 'lucide-react';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import type {
  NodeCatalogItem,
  WorkflowEdge,
  WorkflowNode,
  WorkflowNodeData,
} from '@/types/workflowNode.types';
import type { NodeExecutionStatus } from '@/types/workflowExecution.types';
import { ApprovalNode } from '../nodes/ApprovalNode';
import { BusinessToolNode } from '../nodes/BusinessToolNode';
import { ConditionNode } from '../nodes/ConditionNode';
import { CustomWorkflowNode } from '../nodes/CustomWorkflowNode';
import { DelayNode } from '../nodes/DelayNode';
import { EndNode } from '../nodes/EndNode';
import { NotificationNode } from '../nodes/NotificationNode';
import { TriggerNode } from '../nodes/TriggerNode';
import { VoiceAgentNode } from '../nodes/VoiceAgentNode';
import { WorkflowCanvasStatusContext } from '../nodes/WorkflowCanvasStatusContext';

function AIIntelligenceNodeWrapper({ id, data, selected }: NodeProps): JSX.Element {
  return (
    <CustomWorkflowNode
      id={id}
      data={data as WorkflowNodeData}
      selected={selected}
      kindOverride="aiIntelligence"
    />
  );
}

const NODE_TYPES: NodeTypes = {
  trigger: TriggerNode,
  voiceAgent: VoiceAgentNode,
  aiIntelligence: AIIntelligenceNodeWrapper,
  businessTool: BusinessToolNode,
  condition: ConditionNode,
  approval: ApprovalNode,
  notification: NotificationNode,
  delay: DelayNode,
  end: EndNode,
};

interface WorkflowCanvasProps {
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  selectedNodeId: string | null;
  invalidNodeIds: ReadonlySet<string>;
  nodeExecutionStatusMap: Readonly<Record<string, NodeExecutionStatus>>;
  onNodesChange: (changes: NodeChangeset<WorkflowNode>) => void;
  onEdgesChange: (changes: EdgeChangeset<WorkflowEdge>) => void;
  onConnect: (connection: Connection) => void;
  onSelectNode: (nodeId: string | null) => void;
  onDropCatalogItem: (item: NodeCatalogItem, position: { x: number; y: number }) => void;
  onAutoLayout: () => void;
  onDeleteSelected: () => void;
}

function InnerFlowCanvas({
  nodes,
  edges,
  selectedNodeId,
  invalidNodeIds,
  nodeExecutionStatusMap,
  onNodesChange,
  onEdgesChange,
  onConnect,
  onSelectNode,
  onDropCatalogItem,
  onAutoLayout,
  onDeleteSelected,
}: WorkflowCanvasProps): JSX.Element {
  const reducedMotion = useReducedMotion();
  const { screenToFlowPosition, fitView } = useReactFlow();

  const statusCtx = useMemo(
    () => ({ invalidNodeIds, nodeExecutionStatusMap, reducedMotion }),
    [invalidNodeIds, nodeExecutionStatusMap, reducedMotion],
  );

  const styledEdges: WorkflowEdge[] = useMemo(
    () =>
      edges.map((e) => ({
        ...e,
        animated: reducedMotion ? false : Boolean(e.animated),
      })),
    [edges, reducedMotion],
  );

  const handleDragOver = useCallback((event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const handleDrop = useCallback(
    (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      const raw = event.dataTransfer.getData('application/fleetvoice-node');
      if (!raw) return;
      try {
        const parsed = JSON.parse(raw) as NodeCatalogItem;
        const pos = screenToFlowPosition({ x: event.clientX, y: event.clientY });
        onDropCatalogItem(parsed, pos);
      } catch {
        // Ignore invalid drop payload
      }
    },
    [screenToFlowPosition, onDropCatalogItem],
  );

  return (
    <WorkflowCanvasStatusContext.Provider value={statusCtx}>
      <div className="flex h-full min-h-[460px] flex-col">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy/10 bg-surface px-3 py-2 text-[11px]">
          <span className="font-semibold text-navy-muted">
            Interactive Graph Canvas · {nodes.length} nodes · {edges.length} connections
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onAutoLayout}
              className="inline-flex h-7 items-center gap-1 rounded-lg border border-navy/15 bg-frost px-2.5 font-semibold text-navy hover:bg-powder-soft"
            >
              <LayoutGrid className="h-3 w-3" aria-hidden="true" />
              Auto Layout
            </button>
            <button
              type="button"
              onClick={() => void fitView({ duration: reducedMotion ? 0 : 250 })}
              className="inline-flex h-7 items-center rounded-lg border border-navy/15 bg-frost px-2.5 font-semibold text-navy hover:bg-powder-soft"
            >
              Fit View
            </button>
            <button
              type="button"
              disabled={!selectedNodeId}
              onClick={onDeleteSelected}
              aria-label="Delete selected canvas nodes"
              className="inline-flex h-7 items-center gap-1 rounded-lg border border-coral-deep/30 bg-coral-soft/50 px-2.5 font-semibold text-coral-ink disabled:opacity-45"
            >
              <Trash2 className="h-3 w-3" aria-hidden="true" />
              Delete Node
            </button>
          </div>
        </div>

        <div
          className="relative min-h-[410px] flex-1 bg-frost/60"
          onDragOver={handleDragOver}
          onDrop={handleDrop}
        >
          <ReactFlow<WorkflowNode, WorkflowEdge>
            nodes={nodes}
            edges={styledEdges}
            nodeTypes={NODE_TYPES}
            defaultEdgeOptions={{ style: { stroke: 'var(--fv-navy)', strokeWidth: 2 } }}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={(_evt, node) => onSelectNode(node.id)}
            onPaneClick={() => onSelectNode(null)}
            fitView
            deleteKeyCode={['Delete', 'Backspace']}
          >
            <Background color="var(--fv-muted)" gap={20} size={1} />
            <Controls />
            <MiniMap nodeColor="var(--fv-powder)" maskColor="var(--fv-frost)" pannable zoomable />
          </ReactFlow>
        </div>

        <div className="border-t border-navy/10 bg-surface px-3 py-2 text-[11px] lg:hidden">
          <strong className="mb-1 block text-navy">
            Accessible Mobile Node Selector (No Drag Required)
          </strong>
          <div className="flex flex-wrap gap-1.5">
            {nodes.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => onSelectNode(n.id)}
                className={`rounded-lg px-2.5 py-1 font-semibold ${
                  selectedNodeId === n.id
                    ? 'bg-navy text-frost'
                    : 'border border-navy/15 bg-frost text-navy'
                }`}
              >
                {n.data.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </WorkflowCanvasStatusContext.Provider>
  );
}

export default function WorkflowCanvas(props: WorkflowCanvasProps): JSX.Element {
  return (
    <ReactFlowProvider>
      <InnerFlowCanvas {...props} />
    </ReactFlowProvider>
  );
}
