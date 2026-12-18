import { create } from 'zustand';
import { INITIAL_WORKFLOWS, WORKFLOW_TEMPLATES } from '@/data/workflowTemplates.mock';
import type { CreateWorkflowValues, WorkflowSettingsValues } from '@/schemas/workflow.schema';
import { validateWorkflowGraph } from '@/services/workflowValidation.service';
import type { Workflow, WorkflowVersion } from '@/types/workflow.types';
import type { WorkflowEdge, WorkflowNode } from '@/types/workflowNode.types';

function cloneNodes(nodes: ReadonlyArray<WorkflowNode>): WorkflowNode[] {
  return nodes.map((n) => ({
    ...n,
    position: { ...n.position },
    data: {
      ...n.data,
      config: {
        ...n.data.config,
        conditions: n.data.config.conditions?.map((c) => ({ ...c })),
        inputMappings: n.data.config.inputMappings?.map((m) => ({ ...m })),
      },
      requiredPermissions: n.data.requiredPermissions ? [...n.data.requiredPermissions] : undefined,
    },
  }));
}

function cloneEdges(edges: ReadonlyArray<WorkflowEdge>): WorkflowEdge[] {
  return edges.map((e) => ({ ...e }));
}

function cloneWorkflows(): Workflow[] {
  return INITIAL_WORKFLOWS.map((wf) => ({
    ...wf,
    trigger: { ...wf.trigger },
    configuration: {
      ...wf.configuration,
      allowedRoles: [...wf.configuration.allowedRoles],
    },
    nodes: cloneNodes(wf.nodes),
    edges: cloneEdges(wf.edges),
    versions: wf.versions.map((v) => ({
      ...v,
      nodes: cloneNodes(v.nodes),
      edges: cloneEdges(v.edges),
    })),
  }));
}

export interface WorkflowsStoreState {
  workflows: Workflow[];
  lastUpdatedLabel: string;

  createWorkflowFromTemplate: (
    workspaceId: string,
    values: CreateWorkflowValues,
    creatorName: string,
  ) => Workflow;

  duplicateWorkflow: (workflowId: string, actorName: string) => Workflow | null;

  saveWorkflowDraftGraph: (
    workflowId: string,
    nodes: WorkflowNode[],
    edges: WorkflowEdge[],
    meta?: { name?: string; description?: string },
  ) => void;

  publishWorkflow: (
    workflowId: string,
    actorName: string,
    description?: string,
  ) => { ok: boolean; error?: string };

  pauseWorkflow: (workflowId: string) => void;
  archiveWorkflow: (workflowId: string) => void;
  deleteDraftWorkflow: (workflowId: string) => { ok: boolean; error?: string };

  restoreVersionAsDraft: (
    workflowId: string,
    versionId: string,
    actorName: string,
  ) => { ok: boolean; error?: string };

  updateWorkflowSettings: (workflowId: string, values: WorkflowSettingsValues) => void;
  resetWorkflowsStore: () => void;
}

export const useWorkflowsStore = create<WorkflowsStoreState>((set, get) => ({
  workflows: cloneWorkflows(),
  lastUpdatedLabel: 'Seeded workflow library',

  createWorkflowFromTemplate: (workspaceId, values, creatorName) => {
    const template =
      WORKFLOW_TEMPLATES.find((t) => t.id === values.templateId) ??
      WORKFLOW_TEMPLATES[WORKFLOW_TEMPLATES.length - 1];
    const id = `WF-${Math.floor(300 + Math.random() * 690)}`;
    const nodesCopy = cloneNodes(template.nodes);
    const edgesCopy = cloneEdges(template.edges);
    const nowLabel = 'Just now (Simulated)';

    const initialVersion: WorkflowVersion = {
      id: `ver-${id}-1`,
      workflowId: id,
      versionNumber: 1,
      status: 'Draft',
      description: `Created draft from template "${template.name}".`,
      createdAt: nowLabel,
      createdBy: creatorName,
      immutable: false,
      nodes: cloneNodes(nodesCopy),
      edges: cloneEdges(edgesCopy),
    };

    const created: Workflow = {
      id,
      workspaceId,
      name: values.name.trim(),
      description: values.description.trim(),
      category: values.category,
      status: 'Draft',
      region: values.region,
      trigger: {
        type: template.triggerType,
        region: values.region,
        eventFilter: 'Simulated template trigger',
        schedulePreference: 'Manual / Event-driven',
        samplePayloadJson:
          nodesCopy.find((n) => n.type === 'trigger')?.data.config.samplePayloadJson ??
          '{"shipmentId":"SHP-4812"}',
      },
      associatedVoiceAgentId:
        nodesCopy.find((n) => n.type === 'voiceAgent')?.data.config.voiceAgentId ?? null,
      associatedVoiceAgentName:
        nodesCopy.find((n) => n.type === 'voiceAgent')?.data.config.voiceAgentName ?? null,
      currentVersionNumber: 1,
      versions: [initialVersion],
      nodes: nodesCopy,
      edges: edgesCopy,
      configuration: {
        executionTimeoutSeconds: 180,
        maxRetryAttempts: 2,
        maxExecutionSteps: 25,
        notifyOnFailure: true,
        requireApprovalForSensitiveActions: true,
        allowedRoles: ['Organization Owner', 'Organization Admin', 'Operations Manager'],
        maxRunsPerHourDemo: 40,
      },
      simulatedExecutionCount: 0,
      successRatePct: 100,
      lastModified: nowLabel,
      createdBy: creatorName,
    };

    set((state) => ({
      workflows: [created, ...state.workflows],
      lastUpdatedLabel: `Created draft ${created.id}`,
    }));
    return created;
  },

  duplicateWorkflow: (workflowId, actorName) => {
    const src = get().workflows.find((w) => w.id === workflowId);
    if (!src) return null;
    const id = `WF-${Math.floor(300 + Math.random() * 690)}`;
    const copyNodes = cloneNodes(src.nodes);
    const copyEdges = cloneEdges(src.edges);

    const copy: Workflow = {
      ...src,
      id,
      name: `${src.name} (Copy)`,
      status: 'Draft',
      currentVersionNumber: 1,
      nodes: copyNodes,
      edges: copyEdges,
      versions: [
        {
          id: `ver-${id}-1`,
          workflowId: id,
          versionNumber: 1,
          status: 'Draft',
          description: `Duplicated from ${src.id} v${src.currentVersionNumber}.`,
          createdAt: 'Just now (Simulated)',
          createdBy: actorName,
          immutable: false,
          nodes: cloneNodes(copyNodes),
          edges: cloneEdges(copyEdges),
        },
      ],
      simulatedExecutionCount: 0,
      lastModified: 'Just now (Simulated)',
      createdBy: actorName,
    };

    set((state) => ({
      workflows: [copy, ...state.workflows],
      lastUpdatedLabel: `Duplicated ${src.id} -> ${copy.id}`,
    }));
    return copy;
  },

  saveWorkflowDraftGraph: (workflowId, nodes, edges, meta) => {
    set((state) => ({
      workflows: state.workflows.map((wf) => {
        if (wf.id !== workflowId) return wf;
        const copyNodes = cloneNodes(nodes);
        const copyEdges = cloneEdges(edges);
        const triggerNode = copyNodes.find((n) => n.type === 'trigger');
        const voiceNode = copyNodes.find((n) => n.type === 'voiceAgent');

        // Keep published versions immutable; update active Draft version or spawn new draft metadata
        const hasEditableDraft = wf.versions.some(
          (v) => v.versionNumber === wf.currentVersionNumber && !v.immutable,
        );
        const updatedVersions = hasEditableDraft
          ? wf.versions.map((v) =>
              v.versionNumber === wf.currentVersionNumber && !v.immutable
                ? { ...v, nodes: cloneNodes(copyNodes), edges: cloneEdges(copyEdges) }
                : v,
            )
          : [
              ...wf.versions,
              {
                id: `ver-${wf.id}-${wf.currentVersionNumber + 1}`,
                workflowId: wf.id,
                versionNumber: wf.currentVersionNumber + 1,
                status: 'Draft' as const,
                description: 'Saved draft edits',
                createdAt: 'Just now (Simulated)',
                createdBy: wf.createdBy,
                immutable: false,
                nodes: cloneNodes(copyNodes),
                edges: cloneEdges(copyEdges),
              },
            ];
        const nextVersionNumber = hasEditableDraft
          ? wf.currentVersionNumber
          : wf.currentVersionNumber + 1;

        return {
          ...wf,
          name: meta?.name?.trim() || wf.name,
          description: meta?.description?.trim() || wf.description,
          status: wf.status === 'Published' && !hasEditableDraft ? 'Draft' : wf.status,
          currentVersionNumber: nextVersionNumber,
          versions: updatedVersions,
          nodes: copyNodes,
          edges: copyEdges,
          trigger: triggerNode?.data.config.triggerType
            ? { ...wf.trigger, type: triggerNode.data.config.triggerType }
            : wf.trigger,
          associatedVoiceAgentId: voiceNode?.data.config.voiceAgentId ?? wf.associatedVoiceAgentId,
          associatedVoiceAgentName:
            voiceNode?.data.config.voiceAgentName ?? wf.associatedVoiceAgentName,
          lastModified: 'Just now (Simulated)',
        };
      }),
      lastUpdatedLabel: `Saved draft ${workflowId}`,
    }));
  },

  publishWorkflow: (workflowId, actorName, description) => {
    const wf = get().workflows.find((w) => w.id === workflowId);
    if (!wf) return { ok: false, error: 'Workflow not found.' };

    const validation = validateWorkflowGraph({ workflow: wf, nodes: wf.nodes, edges: wf.edges });
    if (!validation.valid) {
      return {
        ok: false,
        error: `Validation failed (${validation.errors.length} error(s)): ${validation.errors[0]?.message ?? 'Fix graph errors before publishing.'}`,
      };
    }

    const nextVer = wf.versions.some(
      (v) => v.versionNumber === wf.currentVersionNumber && !v.immutable,
    )
      ? wf.currentVersionNumber
      : wf.currentVersionNumber + 1;

    set((state) => ({
      workflows: state.workflows.map((item) => {
        if (item.id !== workflowId) return item;
        const archivedPrev = item.versions.map((v) =>
          v.status === 'Published' ? { ...v, status: 'Archived' as const, immutable: true } : v,
        );
        const existingDraftIdx = archivedPrev.findIndex(
          (v) => v.versionNumber === nextVer && !v.immutable,
        );
        const publishedSnapshot: WorkflowVersion = {
          id: `ver-${item.id}-${nextVer}`,
          workflowId: item.id,
          versionNumber: nextVer,
          status: 'Published',
          description:
            description?.trim() || `Published immutable snapshot v${nextVer} (Simulated).`,
          createdAt: 'Just now (Simulated)',
          createdBy: actorName,
          immutable: true,
          nodes: cloneNodes(item.nodes),
          edges: cloneEdges(item.edges),
        };
        const nextVersions =
          existingDraftIdx >= 0
            ? archivedPrev.map((v, i) => (i === existingDraftIdx ? publishedSnapshot : v))
            : [...archivedPrev, publishedSnapshot];

        return {
          ...item,
          status: 'Published',
          currentVersionNumber: nextVer,
          versions: nextVersions,
          lastModified: 'Just now (Simulated)',
        };
      }),
      lastUpdatedLabel: `Published ${workflowId} v${nextVer} (Immutable snapshot)`,
    }));

    return { ok: true };
  },

  pauseWorkflow: (workflowId) =>
    set((state) => ({
      workflows: state.workflows.map((w) =>
        w.id === workflowId ? { ...w, status: 'Paused', lastModified: 'Just now (Simulated)' } : w,
      ),
    })),

  archiveWorkflow: (workflowId) =>
    set((state) => ({
      workflows: state.workflows.map((w) =>
        w.id === workflowId
          ? { ...w, status: 'Archived', lastModified: 'Just now (Simulated)' }
          : w,
      ),
    })),

  deleteDraftWorkflow: (workflowId) => {
    const wf = get().workflows.find((w) => w.id === workflowId);
    if (!wf) return { ok: false, error: 'Workflow not found.' };
    if (wf.status !== 'Draft') {
      return {
        ok: false,
        error: 'Only Draft workflows can be deleted; archive Published workflows instead.',
      };
    }
    set((state) => ({
      workflows: state.workflows.filter((w) => w.id !== workflowId),
      lastUpdatedLabel: `Deleted draft ${workflowId}`,
    }));
    return { ok: true };
  },

  restoreVersionAsDraft: (workflowId, versionId, actorName) => {
    const wf = get().workflows.find((w) => w.id === workflowId);
    const ver = wf?.versions.find((v) => v.id === versionId);
    if (!wf || !ver) return { ok: false, error: 'Workflow version not found.' };

    const nextVerNum = Math.max(...wf.versions.map((v) => v.versionNumber)) + 1;
    const restoredNodes = cloneNodes(ver.nodes);
    const restoredEdges = cloneEdges(ver.edges);

    const newDraftVersion: WorkflowVersion = {
      id: `ver-${wf.id}-${nextVerNum}`,
      workflowId: wf.id,
      versionNumber: nextVerNum,
      status: 'Draft',
      description: `Restored from immutable v${ver.versionNumber} by ${actorName}.`,
      createdAt: 'Just now (Simulated)',
      createdBy: actorName,
      immutable: false,
      nodes: cloneNodes(restoredNodes),
      edges: cloneEdges(restoredEdges),
    };

    set((state) => ({
      workflows: state.workflows.map((item) =>
        item.id === workflowId
          ? {
              ...item,
              status: 'Draft',
              currentVersionNumber: nextVerNum,
              nodes: restoredNodes,
              edges: restoredEdges,
              versions: [...item.versions, newDraftVersion],
              lastModified: 'Just now (Simulated)',
            }
          : item,
      ),
      lastUpdatedLabel: `Restored ${workflowId} v${ver.versionNumber} -> Draft v${nextVerNum}`,
    }));

    return { ok: true };
  },

  updateWorkflowSettings: (workflowId, values) =>
    set((state) => ({
      workflows: state.workflows.map((wf) =>
        wf.id === workflowId
          ? {
              ...wf,
              name: values.name.trim(),
              description: values.description.trim(),
              category: values.category,
              region: values.region,
              configuration: {
                ...wf.configuration,
                executionTimeoutSeconds: values.executionTimeoutSeconds,
                maxRetryAttempts: values.maxRetryAttempts,
                maxExecutionSteps: values.maxExecutionSteps,
                maxRunsPerHourDemo: values.maxRunsPerHourDemo,
                notifyOnFailure: values.notifyOnFailure,
                requireApprovalForSensitiveActions: values.requireApprovalForSensitiveActions,
              },
              lastModified: 'Just now (Simulated)',
            }
          : wf,
      ),
      lastUpdatedLabel: `Updated settings on ${workflowId}`,
    })),

  resetWorkflowsStore: () =>
    set({
      workflows: cloneWorkflows(),
      lastUpdatedLabel: 'Seeded workflow library',
    }),
}));
