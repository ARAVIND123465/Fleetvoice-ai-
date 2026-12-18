import type { NodeProps } from '@xyflow/react';
import type { WorkflowNodeData } from '@/types/workflowNode.types';
import { CustomWorkflowNode } from './CustomWorkflowNode';

export function NotificationNode({ id, data, selected }: NodeProps): JSX.Element {
  return (
    <CustomWorkflowNode
      id={id}
      data={data as WorkflowNodeData}
      selected={selected}
      kindOverride="notification"
    />
  );
}
