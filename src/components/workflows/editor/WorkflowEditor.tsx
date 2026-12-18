import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { useWorkflowSimulation } from '@/hooks/useWorkflowSimulation';
import { useWorkflowValidation } from '@/hooks/useWorkflowValidation';
import { useApprovalsStore } from '@/stores/approvals.store';
import { useAuthStore } from '@/stores/auth.store';
import { useWorkflowEditorStore } from '@/stores/workflowEditor.store';
import { useWorkflowExecutionStore } from '@/stores/workflowExecution.store';
import { useWorkflowsStore } from '@/stores/workflows.store';
import type { Workflow } from '@/types/workflow.types';
import type { NodeExecutionStatus } from '@/types/workflowExecution.types';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton';
import { NodeConfigurationPanel } from '../configuration/NodeConfigurationPanel';
import { ExecutionDebugPanel } from '../execution/ExecutionDebugPanel';
import { WorkflowValidationPanel } from '../validation/WorkflowValidationPanel';
import { NodeLibrary } from './NodeLibrary';
import { WorkflowToolbar } from './WorkflowToolbar';

const WorkflowCanvas = lazy(() => import('../canvas/WorkflowCanvas'));

interface WorkflowEditorProps {
  workflow: Workflow;
}

export function WorkflowEditor({ workflow }: WorkflowEditorProps): JSX.Element {
  useWorkflowSimulation();

  const actorName = useAuthStore((s) => s.user.fullName);
  const currentRole = useAuthStore((s) => s.user.role);

  const saveWorkflowDraftGraph = useWorkflowsStore((s) => s.saveWorkflowDraftGraph);
  const publishWorkflow = useWorkflowsStore((s) => s.publishWorkflow);
  const pauseWorkflow = useWorkflowsStore((s) => s.pauseWorkflow);

  const draftName = useWorkflowEditorStore((s) => s.draftName);
  const draftDescription = useWorkflowEditorStore((s) => s.draftDescription);
  const nodes = useWorkflowEditorStore((s) => s.nodes);
  const edges = useWorkflowEditorStore((s) => s.edges);
  const selectedNodeId = useWorkflowEditorStore((s) => s.selectedNodeId);
  const dirty = useWorkflowEditorStore((s) => s.dirty);
  const fullscreen = useWorkflowEditorStore((s) => s.fullscreen);
  const debugPanelOpen = useWorkflowEditorStore((s) => s.debugPanelOpen);
  const pastHistory = useWorkflowEditorStore((s) => s.pastHistory);
  const futureHistory = useWorkflowEditorStore((s) => s.futureHistory);
  const storedValidation = useWorkflowEditorStore((s) => s.validation);

  const setDraftMeta = useWorkflowEditorStore((s) => s.setDraftMeta);
  const onNodesChange = useWorkflowEditorStore((s) => s.onNodesChange);
  const onEdgesChange = useWorkflowEditorStore((s) => s.onEdgesChange);
  const onConnect = useWorkflowEditorStore((s) => s.onConnect);
  const addNodeFromCatalog = useWorkflowEditorStore((s) => s.addNodeFromCatalog);
  const selectNode = useWorkflowEditorStore((s) => s.selectNode);
  const deleteSelectedNodes = useWorkflowEditorStore((s) => s.deleteSelectedNodes);
  const copySelectedNodes = useWorkflowEditorStore((s) => s.copySelectedNodes);
  const pasteClipboardNodes = useWorkflowEditorStore((s) => s.pasteClipboardNodes);
  const autoLayoutNodes = useWorkflowEditorStore((s) => s.autoLayoutNodes);
  const updateNodeData = useWorkflowEditorStore((s) => s.updateNodeData);
  const undo = useWorkflowEditorStore((s) => s.undo);
  const redo = useWorkflowEditorStore((s) => s.redo);
  const runValidation = useWorkflowEditorStore((s) => s.runValidation);
  const markSaved = useWorkflowEditorStore((s) => s.markSaved);
  const toggleFullscreen = useWorkflowEditorStore((s) => s.toggleFullscreen);
  const toggleDebugPanel = useWorkflowEditorStore((s) => s.toggleDebugPanel);

  const executions = useWorkflowExecutionStore((s) => s.executions);
  const activeExecutionId = useWorkflowExecutionStore((s) => s.activeExecutionId);
  const startWorkflowTestRun = useWorkflowExecutionStore((s) => s.startWorkflowTestRun);
  const resolvePausedApprovalExecution = useWorkflowExecutionStore(
    (s) => s.resolvePausedApprovalExecution,
  );
  const retryExecution = useWorkflowExecutionStore((s) => s.retryExecution);
  const cancelExecution = useWorkflowExecutionStore((s) => s.cancelExecution);

  const createApprovalRequest = useApprovalsStore((s) => s.createApprovalRequest);

  const liveValidation = useWorkflowValidation(workflow);
  const effectiveValidation = storedValidation ?? liveValidation;

  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmPublishOpen, setConfirmPublishOpen] = useState(false);
  const [publishDesc, setPublishDesc] = useState('');
  const [isolatedRunOnly, setIsolatedRunOnly] = useState(true);

  useEffect(() => {
    if (!dirty) return;
    const handleUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener('beforeunload', handleUnload);
    return () => window.removeEventListener('beforeunload', handleUnload);
  }, [dirty]);

  useEffect(() => {
    const handleKeys = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
      ) {
        return;
      }
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if (
        mod &&
        (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))
      ) {
        e.preventDefault();
        redo();
      } else if (mod && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        copySelectedNodes();
      } else if (mod && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        pasteClipboardNodes();
      }
    };
    window.addEventListener('keydown', handleKeys);
    return () => window.removeEventListener('keydown', handleKeys);
  }, [undo, redo, copySelectedNodes, pasteClipboardNodes]);

  const invalidNodeIds = useMemo(() => {
    const s = new Set<string>();
    effectiveValidation.errors.forEach((err) => {
      if (err.nodeId) s.add(err.nodeId);
    });
    return s;
  }, [effectiveValidation]);

  const activeExecution = useMemo(
    () =>
      executions.find((ex) => ex.id === activeExecutionId && ex.workflowId === workflow.id) ??
      executions.find((ex) => ex.workflowId === workflow.id) ??
      null,
    [executions, activeExecutionId, workflow.id],
  );

  const nodeExecutionStatusMap = useMemo(() => {
    const map: Record<string, NodeExecutionStatus> = {};
    if (activeExecution) {
      activeExecution.nodeExecutions.forEach((ne) => {
        map[ne.nodeId] = ne.status;
      });
    }
    return map;
  }, [activeExecution]);

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId),
    [nodes, selectedNodeId],
  );

  const handleSave = () => {
    saveWorkflowDraftGraph(workflow.id, nodes, edges, {
      name: draftName,
      description: draftDescription,
    });
    markSaved();
    setNotice({
      ok: true,
      text: 'Saved draft graph cleanly (Published versions remain immutable).',
    });
  };

  const handleTestRun = () => {
    saveWorkflowDraftGraph(workflow.id, nodes, edges, {
      name: draftName,
      description: draftDescription,
    });
    const run = startWorkflowTestRun({
      workflow: { ...workflow, nodes, edges, name: draftName || workflow.name },
      triggerPayloadJson: workflow.trigger.samplePayloadJson,
      isolatedTestRun: isolatedRunOnly,
    });
    if (run.status === 'Awaiting approval' && !isolatedRunOnly) {
      const aprNode = nodes.find((n) => n.id === run.pendingApprovalNodeId);
      createApprovalRequest(workflow.workspaceId, {
        region: workflow.region,
        category: 'Sensitive operational action',
        priority: 'High',
        title: aprNode?.data.config.approvalTitle ?? `Workflow ${workflow.name} Approval`,
        description:
          aprNode?.data.config.requestedAction ?? 'Human gate triggered by workflow simulation.',
        relatedIncidentId: run.linkedIncidentId ?? 'INC-904',
        relatedShipmentId: run.linkedShipmentId,
        relatedRecoveryPlanId: null,
        relatedConversationId: null,
        requestedAction: aprNode?.data.config.requestedAction ?? workflow.name,
        businessJustification:
          aprNode?.data.config.businessJustification ?? 'Triggered from shared workflow run.',
        supportingRecords: [run.id, workflow.id],
        requestedBy: `${workflow.name} (${currentRole})`,
        assignedApprover: aprNode?.data.config.assignedApprover ?? 'Deepak K.',
        allowedApproverRoles: [
          'Organization Owner',
          'Organization Admin',
          'Operations Manager',
          'Fleet Manager',
          'Dispatcher',
        ],
        requestedTimestamp: 'Just now (Simulated)',
        deadlineTimestamp: '+20m target',
        remainingMinutesToDeadline: aprNode?.data.config.approvalTimeoutMinutes ?? 20,
        estimatedCostInr: aprNode?.data.config.estimatedCostInr ?? 0,
        operationalImpact: aprNode?.data.config.operationalImpact ?? 'Workflow continuation gate',
        risksAndDependencies: ['Frontend simulated workflow gate'],
      });
    }
    setNotice({
      ok: run.status !== 'Failed',
      text: `${run.id} (${isolatedRunOnly ? 'Isolated Test' : 'Shared Scenario'}): ${run.simulationOutcomeNote}`,
    });
  };

  return (
    <div
      className={`space-y-4 ${fullscreen ? 'fixed inset-0 z-50 overflow-y-auto bg-frost p-4' : ''}`}
    >
      <WorkflowToolbar
        workflow={workflow}
        draftName={draftName}
        draftDescription={draftDescription}
        dirty={dirty}
        canUndo={pastHistory.length > 0}
        canRedo={futureHistory.length > 0}
        onChangeMeta={setDraftMeta}
        onSaveDraft={handleSave}
        onUndo={undo}
        onRedo={redo}
        onValidate={() => {
          const res = runValidation(workflow);
          setNotice({
            ok: res.valid,
            text: res.valid
              ? 'Graph validated cleanly — ready for simulated publishing.'
              : `Validation flagged ${res.errors.length} graph error(s).`,
          });
        }}
        onTestRun={handleTestRun}
        onPublish={() => {
          const res = runValidation(workflow);
          if (!res.valid) {
            setNotice({
              ok: false,
              text: `Publish blocked: ${res.errors[0]?.message ?? 'Resolve validation errors first.'}`,
            });
            return;
          }
          setConfirmPublishOpen(true);
        }}
        onPause={() => {
          pauseWorkflow(workflow.id);
          setNotice({ ok: true, text: `Paused ${workflow.id}.` });
        }}
        onToggleFullscreen={toggleFullscreen}
      />

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <label className="inline-flex items-center gap-2 font-semibold text-navy">
          <input
            type="checkbox"
            checked={isolatedRunOnly}
            onChange={(e) => setIsolatedRunOnly(e.target.checked)}
            className="h-4 w-4 rounded"
          />
          <span>Isolate test runs from shared Approval Center records</span>
        </label>
        <span className="text-[11px] text-navy-muted">
          Shortcuts: Delete (Remove node) · Ctrl/Cmd+Z (Undo) · Ctrl/Cmd+Y (Redo) · Ctrl/Cmd+C/V
          (Copy/Paste)
        </span>
      </div>

      {notice ? (
        <div
          role={notice.ok ? 'status' : 'alert'}
          className={`rounded-2xl border px-4 py-2.5 text-xs font-semibold ${
            notice.ok
              ? 'border-success/25 bg-success-soft text-success'
              : 'border-coral-deep/35 bg-coral-soft/60 text-coral-ink'
          }`}
        >
          {notice.text}
        </div>
      ) : null}

      <WorkflowValidationPanel
        validation={effectiveValidation}
        onSelectNode={(nId) => selectNode(nId)}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[260px_1fr_320px]">
        <div className="max-h-[560px]">
          <NodeLibrary onAddNode={(item) => addNodeFromCatalog(item)} />
        </div>

        <div className="fv-card min-h-[480px] overflow-hidden">
          <Suspense fallback={<LoadingSkeleton />}>
            <WorkflowCanvas
              nodes={nodes}
              edges={edges}
              selectedNodeId={selectedNodeId}
              invalidNodeIds={invalidNodeIds}
              nodeExecutionStatusMap={nodeExecutionStatusMap}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              onSelectNode={selectNode}
              onDropCatalogItem={(item, pos) => addNodeFromCatalog(item, pos)}
              onAutoLayout={autoLayoutNodes}
              onDeleteSelected={deleteSelectedNodes}
            />
          </Suspense>
        </div>

        <div className="max-h-[560px]">
          <NodeConfigurationPanel
            node={selectedNode}
            edges={edges}
            validationIssues={[...effectiveValidation.errors, ...effectiveValidation.warnings]}
            samplePayloadJson={workflow.trigger.samplePayloadJson}
            onUpdateNode={updateNodeData}
          />
        </div>
      </div>

      <ExecutionDebugPanel
        execution={activeExecution}
        open={debugPanelOpen}
        onToggleOpen={toggleDebugPanel}
        onResolveApprovalGate={(decision) => {
          if (!activeExecution) return;
          const updated = resolvePausedApprovalExecution({
            executionId: activeExecution.id,
            workflow: { ...workflow, nodes, edges },
            decision,
            actorName,
          });
          if (updated) {
            setNotice({
              ok: updated.status === 'Completed',
              text: `${updated.id}: ${updated.simulationOutcomeNote}`,
            });
          }
        }}
        onRetryExecution={() => {
          if (!activeExecution) return;
          const retried = retryExecution(activeExecution.id, { ...workflow, nodes, edges });
          if (retried) setNotice({ ok: true, text: `Retried simulation run -> ${retried.id}` });
        }}
        onCancelExecution={() => {
          if (!activeExecution) return;
          cancelExecution(activeExecution.id);
          setNotice({ ok: false, text: `Cancelled active run ${activeExecution.id}.` });
        }}
      />

      <Dialog open={confirmPublishOpen} onOpenChange={setConfirmPublishOpen}>
        <DialogContent>
          <DialogTitle>Publish Immutable Workflow Version (Simulated)?</DialogTitle>
          <DialogDescription>
            Publishing locks snapshot v
            {workflow.currentVersionNumber +
              (workflow.versions.some(
                (v) => v.versionNumber === workflow.currentVersionNumber && !v.immutable,
              )
                ? 0
                : 1)}{' '}
            as immutable. No live background schedules or external webhooks are started.
          </DialogDescription>
          <label className="mt-3 block text-xs font-semibold text-navy">
            Version Release Notes (Optional)
            <input
              type="text"
              value={publishDesc}
              onChange={(e) => setPublishDesc(e.target.value)}
              placeholder="e.g., Added mandatory dispatcher sign-off branch"
              className="mt-1 w-full rounded-xl border border-navy/15 bg-frost/60 px-3 py-2 text-xs text-navy"
            />
          </label>
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmPublishOpen(false)}
              className="rounded-xl border border-navy/15 px-3 py-1.5 text-xs font-semibold text-navy"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                saveWorkflowDraftGraph(workflow.id, nodes, edges, {
                  name: draftName,
                  description: draftDescription,
                });
                const res = publishWorkflow(workflow.id, actorName, publishDesc);
                markSaved();
                setConfirmPublishOpen(false);
                setPublishDesc('');
                setNotice({
                  ok: res.ok,
                  text: res.ok
                    ? `Published immutable snapshot of ${workflow.name}.`
                    : (res.error ?? 'Publish failed.'),
                });
              }}
              className="btn-primary text-xs"
            >
              Confirm Simulated Publish
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
