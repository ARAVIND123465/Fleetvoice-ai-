import { useEffect, useMemo } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { ExternalLink, ShieldCheck, Wrench } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { BUSINESS_TOOLS_REGISTRY } from '@/data/businessTools.mock';
import { KNOWLEDGE_CATEGORIES, SUPPORTED_LANGUAGES } from '@/schemas/knowledgeBase.schema';
import { useIntegrationsStore } from '@/stores/integrations.store';
import { useKnowledgeBaseStore } from '@/stores/knowledgeBase.store';
import { useMcpStore } from '@/stores/mcp.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { VOICE_AGENT_TEMPLATES } from '@/data/agentTemplates.mock';
import {
  AI_INTELLIGENCE_OPERATIONS,
  FLOW_CONTROL_MODES,
  NOTIFICATION_CHANNELS,
  WORKFLOW_TRIGGER_TYPES,
} from '@/data/workflowNodes.mock';
import { nodeParameterSchema, type NodeParameterValues } from '@/schemas/workflowNode.schema';
import { useVoiceAgentsStore } from '@/stores/voiceAgents.store';
import type { BusinessToolId } from '@/types/agentTool.types';
import type { VoiceLanguage } from '@/types/onboarding.types';
import type { WorkflowValidationError } from '@/types/workflow.types';
import type {
  AIIntelligenceOperation,
  FlowControlMode,
  NotificationChannelType,
  WorkflowEdge,
  WorkflowNode,
  WorkflowNodeData,
  WorkflowTriggerType,
} from '@/types/workflowNode.types';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { VariableMappingEditor } from '../variables/VariableMappingEditor';
import { ConditionBuilder } from './ConditionBuilder';

interface NodeConfigurationPanelProps {
  node: WorkflowNode | undefined;
  edges: ReadonlyArray<WorkflowEdge>;
  validationIssues: ReadonlyArray<WorkflowValidationError>;
  samplePayloadJson: string;
  onUpdateNode: (nodeId: string, patch: Partial<WorkflowNodeData>) => void;
}

export function NodeConfigurationPanel({
  node,
  edges,
  validationIssues,
  samplePayloadJson,
  onUpdateNode,
}: NodeConfigurationPanelProps): JSX.Element {
  const agents = useVoiceAgentsStore((s) => s.agents);
  const activeWorkspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const allKbs = useKnowledgeBaseStore((s) => s.knowledgeBases);
  const workspaceKbs = useMemo(
    () =>
      allKbs.filter(
        (kb) => kb.workspaceId === activeWorkspaceId && kb.publicationStatus !== 'Archived',
      ),
    [allKbs, activeWorkspaceId],
  );
  const allConnections = useIntegrationsStore((s) => s.connections);
  const workspaceConnections = useMemo(
    () =>
      allConnections.filter(
        (c) => c.workspaceId === activeWorkspaceId && c.status !== 'Simulated disconnected',
      ),
    [allConnections, activeWorkspaceId],
  );
  const allMcpServers = useMcpStore((s) => s.servers);
  const workspaceMcpServers = useMemo(
    () => allMcpServers.filter((m) => m.workspaceId === activeWorkspaceId),
    [allMcpServers, activeWorkspaceId],
  );

  const {
    register,
    reset,
    handleSubmit,
    formState: { errors },
  } = useForm<NodeParameterValues>({
    resolver: zodResolver(nodeParameterSchema),
    defaultValues: {
      label: node?.data.label ?? '',
      subtitle: node?.data.subtitle ?? '',
      notes: node?.data.config.notes ?? '',
      timeoutSeconds: node?.data.config.timeoutSeconds ?? 60,
      maxRetries: node?.data.config.maxRetries ?? 1,
      waitDurationSeconds: node?.data.config.waitDurationSeconds ?? 15,
      confidenceThreshold: node?.data.config.confidenceThreshold ?? 0.85,
      estimatedCostInr: node?.data.config.estimatedCostInr ?? 0,
      continueOnFail: Boolean(node?.data.config.continueOnFail),
    },
  });

  useEffect(() => {
    if (!node) return;
    reset({
      label: node.data.label,
      subtitle: node.data.subtitle,
      notes: node.data.config.notes ?? '',
      timeoutSeconds: node.data.config.timeoutSeconds ?? 60,
      maxRetries: node.data.config.maxRetries ?? 1,
      waitDurationSeconds: node.data.config.waitDurationSeconds ?? 15,
      confidenceThreshold: node.data.config.confidenceThreshold ?? 0.85,
      estimatedCostInr: node.data.config.estimatedCostInr ?? 0,
      continueOnFail: Boolean(node.data.config.continueOnFail),
    });
  }, [node, reset]);

  if (!node) {
    return (
      <aside className="fv-card flex h-full flex-col justify-center p-5 text-center text-xs text-navy-muted">
        Select any node on the canvas to inspect parameters, variable mappings, output schema, and
        permissions.
      </aside>
    );
  }

  const nodeIssues = validationIssues.filter((i) => i.nodeId === node.id);
  const incomingCount = edges.filter((e) => e.target === node.id).length;
  const outgoingCount = edges.filter((e) => e.source === node.id).length;
  const matchedTool = node.data.config.toolId
    ? BUSINESS_TOOLS_REGISTRY.find((t) => t.id === node.data.config.toolId)
    : undefined;

  const inputClass =
    'mt-1 w-full rounded-lg border border-navy/15 bg-frost/60 px-2.5 py-1.5 text-xs text-navy outline-none focus-visible:border-coral';

  const commitBasic = (vals: NodeParameterValues) => {
    onUpdateNode(node.id, {
      label: vals.label,
      subtitle: vals.subtitle,
      config: {
        ...node.data.config,
        notes: vals.notes,
        timeoutSeconds: vals.timeoutSeconds,
        maxRetries: vals.maxRetries,
        waitDurationSeconds: vals.waitDurationSeconds,
        confidenceThreshold: vals.confidenceThreshold,
        estimatedCostInr: vals.estimatedCostInr,
        continueOnFail: vals.continueOnFail,
      },
    });
  };

  return (
    <aside
      aria-label="Node configuration panel"
      className="fv-card flex h-full flex-col gap-3 overflow-y-auto p-4 text-xs"
    >
      <div className="border-b border-navy/10 pb-2.5">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <StatusBadge tone="powder">{node.data.category}</StatusBadge>
          <span className="font-mono text-[10px] text-navy-muted">
            {node.id} · In:{incomingCount} / Out:{outgoingCount}
          </span>
        </div>
        <h2 className="mt-1 font-display text-base font-semibold text-navy">{node.data.label}</h2>
      </div>

      {nodeIssues.length > 0 ? (
        <div
          role="alert"
          className="rounded-xl border border-coral-deep/35 bg-coral-soft/55 p-2.5 text-[11px] font-semibold text-coral-ink"
        >
          {nodeIssues.map((iss) => (
            <div key={iss.id}>{iss.message}</div>
          ))}
        </div>
      ) : null}

      <Tabs defaultValue="parameters" className="space-y-3">
        <TabsList className="flex w-full flex-wrap justify-start gap-1 rounded-xl bg-frost p-1">
          <TabsTrigger value="parameters" className="px-2 py-1 text-[11px]">
            Parameters
          </TabsTrigger>
          <TabsTrigger value="mapping" className="px-2 py-1 text-[11px]">
            Input Map
          </TabsTrigger>
          <TabsTrigger value="output" className="px-2 py-1 text-[11px]">
            Output
          </TabsTrigger>
          <TabsTrigger value="settings" className="px-2 py-1 text-[11px]">
            Settings
          </TabsTrigger>
          <TabsTrigger value="errors" className="px-2 py-1 text-[11px]">
            Errors
          </TabsTrigger>
          <TabsTrigger value="permissions" className="px-2 py-1 text-[11px]">
            Permissions
          </TabsTrigger>
        </TabsList>

        <TabsContent value="parameters" className="space-y-3">
          <form onSubmit={handleSubmit(commitBasic)} className="space-y-2.5" noValidate>
            <label className="block font-semibold text-navy">
              Node Label *
              <input {...register('label')} className={inputClass} />
              {errors.label ? (
                <span className="text-[11px] text-coral-deep">{errors.label.message}</span>
              ) : null}
            </label>

            <label className="block font-semibold text-navy">
              Subtitle
              <input {...register('subtitle')} className={inputClass} />
            </label>

            {node.type === 'trigger' ? (
              <label className="block font-semibold text-navy">
                Trigger Event Type
                <select
                  value={node.data.config.triggerType ?? 'Manual Trigger'}
                  onChange={(e) =>
                    onUpdateNode(node.id, {
                      config: {
                        ...node.data.config,
                        triggerType: e.target.value as WorkflowTriggerType,
                      },
                    })
                  }
                  className={inputClass}
                >
                  {WORKFLOW_TRIGGER_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}

            {node.type === 'voiceAgent' ? (
              <>
                <label className="block font-semibold text-navy">
                  Published Mock Voice Agent
                  <select
                    value={node.data.config.voiceAgentId ?? ''}
                    onChange={(e) => {
                      const picked =
                        agents.find((a) => a.id === e.target.value) ??
                        VOICE_AGENT_TEMPLATES.find((t) => t.id === e.target.value);
                      onUpdateNode(node.id, {
                        config: {
                          ...node.data.config,
                          voiceAgentId: e.target.value,
                          voiceAgentName: picked?.name ?? e.target.value,
                        },
                      });
                    }}
                    className={inputClass}
                  >
                    {agents.map((ag) => (
                      <option key={ag.id} value={ag.id}>
                        {ag.name} ({ag.status})
                      </option>
                    ))}
                    {VOICE_AGENT_TEMPLATES.map((tpl) => (
                      <option key={tpl.id} value={tpl.id}>
                        {tpl.name} (Template)
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block font-semibold text-navy">
                  Call Language
                  <select
                    value={node.data.config.language ?? 'English'}
                    onChange={(e) =>
                      onUpdateNode(node.id, {
                        config: {
                          ...node.data.config,
                          language: e.target.value as VoiceLanguage,
                        },
                      })
                    }
                    className={inputClass}
                  >
                    {(['English', 'Tamil', 'Hindi', 'Kannada'] as const).map((lang) => (
                      <option key={lang} value={lang}>
                        {lang}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            ) : null}

            {node.type === 'aiIntelligence' ? (
              <>
                <label className="block font-semibold text-navy">
                  AI Operation Type (Simulated)
                  <select
                    value={node.data.config.aiOperation ?? 'Classify Incident'}
                    onChange={(e) =>
                      onUpdateNode(node.id, {
                        config: {
                          ...node.data.config,
                          aiOperation: e.target.value as AIIntelligenceOperation,
                        },
                      })
                    }
                    className={inputClass}
                  >
                    {AI_INTELLIGENCE_OPERATIONS.map((op) => (
                      <option key={op} value={op}>
                        {op}
                      </option>
                    ))}
                  </select>
                </label>

                {node.data.config.aiOperation === 'Knowledge Base Lookup' ? (
                  <div className="space-y-2.5 rounded-xl border border-navy/15 bg-frost/75 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <strong className="text-[11px] font-bold uppercase text-navy">
                        Knowledge Base Lookup Config (Sim)
                      </strong>
                      <Link
                        to="/app/knowledge-base"
                        className="inline-flex items-center gap-1 text-[10px] font-semibold text-coral-deep hover:underline"
                      >
                        Open KB
                        <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                      </Link>
                    </div>

                    <label className="block font-semibold text-navy">
                      Target Knowledge Base
                      <select
                        aria-label="Workflow Knowledge Base selection"
                        value={node.data.config.kbId ?? 'All'}
                        onChange={(e) =>
                          onUpdateNode(node.id, {
                            config: { ...node.data.config, kbId: e.target.value },
                          })
                        }
                        className={inputClass}
                      >
                        <option value="All">All Workspace Published KBs</option>
                        {workspaceKbs.map((kb) => (
                          <option key={kb.id} value={kb.id}>
                            {kb.name} ({kb.id})
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="block font-semibold text-navy">
                      Query Input Mapping
                      <input
                        type="text"
                        aria-label="Knowledge Base query expression"
                        value={node.data.config.kbQueryExpression ?? ''}
                        onChange={(e) =>
                          onUpdateNode(node.id, {
                            config: { ...node.data.config, kbQueryExpression: e.target.value },
                          })
                        }
                        placeholder="{{incident.severity}} breakdown {{vehicle.registrationNumber}}"
                        className={inputClass}
                      />
                    </label>

                    <div className="grid grid-cols-2 gap-2">
                      <label className="block font-semibold text-navy">
                        Category Filter
                        <select
                          aria-label="Workflow KB category filter"
                          value={node.data.config.kbCategoryFilter ?? 'All'}
                          onChange={(e) =>
                            onUpdateNode(node.id, {
                              config: { ...node.data.config, kbCategoryFilter: e.target.value },
                            })
                          }
                          className={inputClass}
                        >
                          <option value="All">All Categories</option>
                          {KNOWLEDGE_CATEGORIES.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="block font-semibold text-navy">
                        Language Filter
                        <select
                          aria-label="Workflow KB language filter"
                          value={node.data.config.kbLanguageFilter ?? 'All'}
                          onChange={(e) =>
                            onUpdateNode(node.id, {
                              config: {
                                ...node.data.config,
                                kbLanguageFilter: e.target.value as VoiceLanguage | 'All',
                              },
                            })
                          }
                          className={inputClass}
                        >
                          <option value="All">All Languages</option>
                          {SUPPORTED_LANGUAGES.map((l) => (
                            <option key={l} value={l}>
                              {l}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <label className="block font-semibold text-navy">
                        Top-K Results
                        <input
                          type="number"
                          min={1}
                          max={10}
                          value={node.data.config.kbTopK ?? 3}
                          onChange={(e) =>
                            onUpdateNode(node.id, {
                              config: {
                                ...node.data.config,
                                kbTopK: Number(e.target.value) || 3,
                              },
                            })
                          }
                          className={inputClass}
                        />
                      </label>

                      <label className="block font-semibold text-navy">
                        Missing Knowledge Behavior
                        <select
                          aria-label="Workflow missing knowledge behavior"
                          value={node.data.config.kbMissingBehavior ?? 'Escalate to dispatcher'}
                          onChange={(e) =>
                            onUpdateNode(node.id, {
                              config: {
                                ...node.data.config,
                                kbMissingBehavior: e.target.value as
                                  | 'Route to fallback branch'
                                  | 'Flag insufficient knowledge'
                                  | 'Escalate to dispatcher',
                              },
                            })
                          }
                          className={inputClass}
                        >
                          <option value="Escalate to dispatcher">Escalate to dispatcher</option>
                          <option value="Route to fallback branch">Route to fallback branch</option>
                          <option value="Flag insufficient knowledge">
                            Flag insufficient knowledge
                          </option>
                        </select>
                      </label>
                    </div>

                    <label className="flex items-center gap-2 font-semibold text-navy">
                      <input
                        type="checkbox"
                        checked={node.data.config.kbRequireCitations ?? true}
                        onChange={(e) =>
                          onUpdateNode(node.id, {
                            config: { ...node.data.config, kbRequireCitations: e.target.checked },
                          })
                        }
                      />
                      Require verifiable source citations (Published-only)
                    </label>

                    <label className="flex items-center gap-2 font-semibold text-coral-ink">
                      <input
                        type="checkbox"
                        checked={Boolean(node.data.config.simulateKbFailure)}
                        onChange={(e) =>
                          onUpdateNode(node.id, {
                            config: { ...node.data.config, simulateKbFailure: e.target.checked },
                          })
                        }
                      />
                      Simulate KB Retrieval Failure Branch
                    </label>
                  </div>
                ) : null}
              </>
            ) : null}

            {node.type === 'businessTool' ? (
              <div className="space-y-3">
                <label className="block font-semibold text-navy">
                  Registered FleetVoice Business Tool
                  <select
                    value={node.data.config.toolId ?? 'verify_driver'}
                    onChange={(e) =>
                      onUpdateNode(node.id, {
                        config: {
                          ...node.data.config,
                          toolId: e.target.value as BusinessToolId,
                        },
                      })
                    }
                    className={inputClass}
                  >
                    {BUSINESS_TOOLS_REGISTRY.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.displayName} ({t.id})
                      </option>
                    ))}
                  </select>
                </label>

                <div className="space-y-2 rounded-xl border border-navy/15 bg-frost/75 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-[11px] font-bold uppercase text-navy">
                      Integration &amp; MCP Binding (Sim)
                    </strong>
                    <Link
                      to="/app/integrations"
                      className="inline-flex items-center gap-1 text-[10px] font-semibold text-coral-deep hover:underline"
                    >
                      Marketplace
                      <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                    </Link>
                  </div>

                  <label className="block font-semibold text-navy">
                    Workspace Connection
                    <select
                      aria-label="Workflow integration connection binding"
                      value={node.data.config.integrationConnectionId ?? ''}
                      onChange={(e) =>
                        onUpdateNode(node.id, {
                          config: {
                            ...node.data.config,
                            integrationConnectionId: e.target.value || undefined,
                          },
                        })
                      }
                      className={inputClass}
                    >
                      <option value="">Internal Business Tool Only</option>
                      {workspaceConnections.map((conn) => (
                        <option key={conn.id} value={conn.id}>
                          {conn.connectionName} ({conn.status})
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block font-semibold text-navy">
                    MCP Server Binding (Optional)
                    <select
                      aria-label="Workflow MCP server binding"
                      value={node.data.config.mcpServerId ?? ''}
                      onChange={(e) =>
                        onUpdateNode(node.id, {
                          config: {
                            ...node.data.config,
                            mcpServerId: e.target.value || undefined,
                          },
                        })
                      }
                      className={inputClass}
                    >
                      <option value="">None</option>
                      {workspaceMcpServers.map((srv) => (
                        <option key={srv.id} value={srv.id}>
                          {srv.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  {node.data.config.mcpServerId ? (
                    <label className="block font-semibold text-navy">
                      MCP Tool Name
                      <input
                        type="text"
                        aria-label="Workflow MCP tool name"
                        value={node.data.config.mcpToolName ?? 'get_shipment_details'}
                        onChange={(e) =>
                          onUpdateNode(node.id, {
                            config: { ...node.data.config, mcpToolName: e.target.value },
                          })
                        }
                        className={inputClass}
                      />
                    </label>
                  ) : null}
                </div>
              </div>
            ) : null}

            {node.type === 'condition' ? (
              <ConditionBuilder
                conditions={node.data.config.conditions ?? []}
                onChange={(nextConds) =>
                  onUpdateNode(node.id, {
                    config: { ...node.data.config, conditions: nextConds },
                  })
                }
              />
            ) : null}

            {node.type === 'approval' ? (
              <>
                <label className="block font-semibold text-navy">
                  Approval Request Title
                  <input
                    value={node.data.config.approvalTitle ?? ''}
                    onChange={(e) =>
                      onUpdateNode(node.id, {
                        config: { ...node.data.config, approvalTitle: e.target.value },
                      })
                    }
                    className={inputClass}
                  />
                </label>
                <label className="block font-semibold text-navy">
                  Authorized Approver Role
                  <select
                    value={node.data.config.approverRole ?? 'Dispatcher'}
                    onChange={(e) =>
                      onUpdateNode(node.id, {
                        config: { ...node.data.config, approverRole: e.target.value },
                      })
                    }
                    className={inputClass}
                  >
                    {[
                      'Dispatcher',
                      'Fleet Manager',
                      'Operations Manager',
                      'Organization Owner',
                    ].map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block font-semibold text-navy">
                  Estimated Mock Cost (INR)
                  <input type="number" {...register('estimatedCostInr')} className={inputClass} />
                </label>
              </>
            ) : null}

            {node.type === 'notification' ? (
              <>
                <label className="block font-semibold text-navy">
                  Notification Channel (Simulated)
                  <select
                    value={node.data.config.channel ?? 'Dispatcher notification'}
                    onChange={(e) =>
                      onUpdateNode(node.id, {
                        config: {
                          ...node.data.config,
                          channel: e.target.value as NotificationChannelType,
                        },
                      })
                    }
                    className={inputClass}
                  >
                    {NOTIFICATION_CHANNELS.map((ch) => (
                      <option key={ch} value={ch}>
                        {ch}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block font-semibold text-navy">
                  Message Template (Dynamic Tokens)
                  <textarea
                    rows={3}
                    value={node.data.config.messageTemplate ?? ''}
                    onChange={(e) =>
                      onUpdateNode(node.id, {
                        config: { ...node.data.config, messageTemplate: e.target.value },
                      })
                    }
                    className={inputClass}
                  />
                </label>
              </>
            ) : null}

            {node.type === 'delay' ? (
              <>
                <label className="block font-semibold text-navy">
                  Flow Control Mode
                  <select
                    value={node.data.config.flowMode ?? 'Retry'}
                    onChange={(e) =>
                      onUpdateNode(node.id, {
                        config: {
                          ...node.data.config,
                          flowMode: e.target.value as FlowControlMode,
                        },
                      })
                    }
                    className={inputClass}
                  >
                    {FLOW_CONTROL_MODES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block font-semibold text-navy">
                  Wait Duration (seconds, bounded)
                  <input
                    type="number"
                    {...register('waitDurationSeconds')}
                    className={inputClass}
                  />
                </label>
              </>
            ) : null}

            <button type="submit" className="btn-primary w-full text-xs">
              Apply Node Parameters
            </button>
          </form>
        </TabsContent>

        <TabsContent value="mapping">
          <VariableMappingEditor
            mappings={node.data.config.inputMappings ?? []}
            samplePayloadJson={samplePayloadJson}
            onChange={(nextMappings) =>
              onUpdateNode(node.id, {
                config: { ...node.data.config, inputMappings: nextMappings },
              })
            }
          />
        </TabsContent>

        <TabsContent value="output" className="space-y-2">
          <strong className="text-navy">Expected Output JSON (Simulated Fixture)</strong>
          <pre className="overflow-x-auto rounded-xl border border-navy/10 bg-navy p-3 font-mono text-[11px] text-frost">
            {node.data.outputPreviewJson}
          </pre>
        </TabsContent>

        <TabsContent value="settings" className="space-y-2">
          <form onSubmit={handleSubmit(commitBasic)} className="space-y-2">
            <label className="block font-semibold text-navy">
              Timeout Seconds
              <input type="number" {...register('timeoutSeconds')} className={inputClass} />
            </label>
            <label className="block font-semibold text-navy">
              Bounded Retries (0–5)
              <input type="number" {...register('maxRetries')} className={inputClass} />
            </label>
            <label className="block font-semibold text-navy">
              Confidence Threshold (0.1–1.0)
              <input
                type="number"
                step="0.05"
                {...register('confidenceThreshold')}
                className={inputClass}
              />
            </label>
            <button type="submit" className="btn-primary w-full text-xs">
              Save Node Settings
            </button>
          </form>
        </TabsContent>

        <TabsContent value="errors" className="space-y-3">
          <label className="flex items-center gap-2 font-semibold text-navy">
            <input
              type="checkbox"
              checked={Boolean(node.data.config.continueOnFail)}
              onChange={(e) =>
                onUpdateNode(node.id, {
                  config: { ...node.data.config, continueOnFail: e.target.checked },
                })
              }
              className="h-4 w-4 rounded"
            />
            <span>Continue on non-critical failure</span>
          </label>
          <label className="flex items-center gap-2 font-semibold text-coral-ink">
            <input
              type="checkbox"
              checked={Boolean(node.data.config.simulateToolFailure)}
              onChange={(e) =>
                onUpdateNode(node.id, {
                  config: { ...node.data.config, simulateToolFailure: e.target.checked },
                })
              }
              className="h-4 w-4 rounded"
            />
            <span>Inject simulated tool/node failure during test runs</span>
          </label>
        </TabsContent>

        <TabsContent value="permissions" className="space-y-2">
          {matchedTool ? (
            <div className="space-y-1.5 rounded-xl border border-navy/10 bg-frost/60 p-3">
              <div className="flex items-center gap-1.5 font-bold text-navy">
                <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                {matchedTool.displayName}
              </div>
              <p className="text-navy-muted">{matchedTool.description}</p>
              <div className="font-mono text-[11px] text-navy">
                Permissions: {matchedTool.permissions.join(', ')}
              </div>
              {matchedTool.requiresApproval ? (
                <div className="inline-flex items-center gap-1 font-semibold text-coral-ink">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Mandatory human approval gate enforced.
                </div>
              ) : null}
            </div>
          ) : (
            <div className="rounded-xl border border-navy/10 bg-frost/60 p-3 text-navy-muted">
              Standard workspace designer permissions apply (simulation control only).
            </div>
          )}
        </TabsContent>
      </Tabs>
    </aside>
  );
}
