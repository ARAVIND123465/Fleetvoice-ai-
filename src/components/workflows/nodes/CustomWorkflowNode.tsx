import { Handle, Position } from '@xyflow/react';
import {
  AlertTriangle,
  Bell,
  Bot,
  CheckCircle2,
  Clock,
  Flag,
  GitBranch,
  Loader2,
  Play,
  ShieldCheck,
  Sparkles,
  Wrench,
  XCircle,
} from 'lucide-react';
import type { WorkflowNodeData, WorkflowNodeKind } from '@/types/workflowNode.types';
import { useWorkflowCanvasStatus } from './WorkflowCanvasStatusContext';

interface CustomWorkflowNodeProps {
  id: string;
  data: WorkflowNodeData;
  selected?: boolean;
  kindOverride?: WorkflowNodeKind;
}

function resolveKindIcon(kind: WorkflowNodeKind) {
  switch (kind) {
    case 'trigger':
      return Play;
    case 'voiceAgent':
      return Bot;
    case 'aiIntelligence':
      return Sparkles;
    case 'businessTool':
      return Wrench;
    case 'condition':
      return GitBranch;
    case 'approval':
      return ShieldCheck;
    case 'notification':
      return Bell;
    case 'delay':
      return Clock;
    case 'end':
      return Flag;
  }
}

export function CustomWorkflowNode({
  id,
  data,
  selected = false,
  kindOverride,
}: CustomWorkflowNodeProps): JSX.Element {
  const { invalidNodeIds, nodeExecutionStatusMap, reducedMotion } = useWorkflowCanvasStatus();
  const kind = kindOverride ?? data.nodeKind;
  const Icon = resolveKindIcon(kind);

  const isInvalid = invalidNodeIds.has(id);
  const execStatus = nodeExecutionStatusMap[id];

  const borderClass = isInvalid
    ? 'border-coral-deep ring-2 ring-coral/40'
    : execStatus === 'Failed'
      ? 'border-coral-deep bg-coral-soft/25'
      : execStatus === 'Awaiting approval'
        ? 'border-coral bg-coral-soft/35'
        : execStatus === 'Completed'
          ? 'border-success bg-success-soft/20'
          : selected
            ? 'border-powder-deep bg-powder-soft/45 ring-2 ring-powder/60'
            : 'border-navy/20 bg-surface';

  const headerBg =
    kind === 'approval' || isInvalid
      ? 'bg-coral-soft text-coral-ink'
      : kind === 'trigger' || kind === 'aiIntelligence'
        ? 'bg-navy text-frost'
        : 'bg-powder-soft text-navy';

  return (
    <div
      className={`min-w-[215px] max-w-[245px] rounded-2xl border-2 text-xs shadow-md ${
        reducedMotion ? '' : 'transition-colors duration-150'
      } ${borderClass}`}
    >
      {kind !== 'trigger' ? (
        <Handle
          type="target"
          position={Position.Left}
          className="!h-3 !w-3 !border-2 !border-surface !bg-navy"
        />
      ) : null}

      <div
        className={`flex items-center justify-between gap-2 rounded-t-[13px] px-3 py-2 ${headerBg}`}
      >
        <div className="flex items-center gap-1.5 font-bold">
          <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate text-[11px]">{data.category}</span>
        </div>
        {isInvalid ? (
          <span className="inline-flex items-center gap-0.5 rounded bg-surface/90 px-1.5 py-0.5 text-[9px] font-bold text-coral-ink">
            <AlertTriangle className="h-2.5 w-2.5" aria-hidden="true" /> Invalid
          </span>
        ) : null}
      </div>

      <div className="space-y-1.5 p-3">
        <strong className="block font-semibold leading-snug text-navy">{data.label}</strong>
        <p className="truncate text-[11px] text-navy-muted">{data.subtitle}</p>

        {execStatus ? (
          <div className="mt-1 flex items-center gap-1 rounded-lg border border-navy/10 bg-frost/80 px-2 py-1 text-[10px] font-bold text-navy">
            {execStatus === 'Completed' ? (
              <CheckCircle2 className="h-3 w-3 text-success" aria-hidden="true" />
            ) : execStatus === 'Failed' ? (
              <XCircle className="h-3 w-3 text-coral-deep" aria-hidden="true" />
            ) : execStatus === 'Running' ? (
              <Loader2
                className={`h-3 w-3 text-navy ${reducedMotion ? '' : 'animate-spin'}`}
                aria-hidden="true"
              />
            ) : (
              <Clock className="h-3 w-3 text-coral-ink" aria-hidden="true" />
            )}
            <span>{execStatus}</span>
          </div>
        ) : null}

        {kind === 'condition' ? (
          <div className="flex justify-between pt-1 text-[10px] font-bold text-navy-muted">
            <span>False ↓</span>
            <span>True →</span>
          </div>
        ) : null}

        {kind === 'approval' ? (
          <div className="flex justify-between pt-1 text-[10px] font-bold text-coral-ink">
            <span>Rejected ↓</span>
            <span>Approved →</span>
          </div>
        ) : null}
      </div>

      {kind === 'condition' ? (
        <>
          <Handle
            id="true"
            type="source"
            position={Position.Right}
            style={{ top: '38%' }}
            className="!h-3 !w-3 !border-2 !border-surface !bg-success"
          />
          <Handle
            id="false"
            type="source"
            position={Position.Right}
            style={{ top: '76%' }}
            className="!h-3 !w-3 !border-2 !border-surface !bg-coral-deep"
          />
        </>
      ) : kind === 'approval' ? (
        <>
          <Handle
            id="approved"
            type="source"
            position={Position.Right}
            style={{ top: '38%' }}
            className="!h-3 !w-3 !border-2 !border-surface !bg-success"
          />
          <Handle
            id="rejected"
            type="source"
            position={Position.Right}
            style={{ top: '76%' }}
            className="!h-3 !w-3 !border-2 !border-surface !bg-coral-deep"
          />
        </>
      ) : kind !== 'end' ? (
        <Handle
          type="source"
          position={Position.Right}
          className="!h-3 !w-3 !border-2 !border-surface !bg-navy"
        />
      ) : null}
    </div>
  );
}
