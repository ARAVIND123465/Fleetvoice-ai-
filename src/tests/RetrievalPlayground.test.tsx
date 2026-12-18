import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import '@/i18n';
import App from '@/App';
import { INITIAL_WORKFLOWS } from '@/data/workflowTemplates.mock';
import { retrievalQuerySchema } from '@/schemas/retrieval.schema';
import { executeSimulatedRetrieval } from '@/services/mockRetrieval.service';
import { startDeterministicWorkflowSimulation } from '@/services/workflowSimulation.service';
import { useAuthStore } from '@/stores/auth.store';
import { useKnowledgeBaseStore } from '@/stores/knowledgeBase.store';
import { useOnboardingStore } from '@/stores/onboarding.store';
import { useRetrievalPlaygroundStore } from '@/stores/retrievalPlayground.store';
import { useVoiceAgentsStore } from '@/stores/voiceAgents.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import type { Workflow } from '@/types/workflow.types';

describe('Task 16 — RAG Retrieval Playground, Citations, Published-Only, Agent & Workflow Integration', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useOnboardingStore.getState().resetOnboarding();
    useKnowledgeBaseStore.getState().resetKnowledgeStore();
    useRetrievalPlaygroundStore.getState().resetRetrievalHistory();
    useVoiceAgentsStore.getState().resetStudio();
    useWorkspaceStore.getState().setActiveWorkspace('ws-primary');
    useAuthStore.getState().signInSimulated({
      fullName: 'Aravindhan R.',
      workEmail: 'aravindhan@fleetvoice-demo.example',
      role: 'Organization Owner',
    });
    useOnboardingStore.getState().completeOnboarding();
  });

  it('validates retrieval query constraints', () => {
    const tooShort = retrievalQuerySchema.safeParse({
      question: 'hi',
      knowledgeBaseId: 'All',
      agentId: 'None',
      language: 'All',
      categoryFilter: 'All',
      topK: 3,
      minScore: 0.3,
      searchStrategy: 'Keyword search',
      publishedOnly: true,
      requireCitations: true,
    });
    expect(tooShort.success).toBe(false);
  });

  it('runs breakdown retrieval in the Playground with citations, navigates to document, and handles missing knowledge fallback', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/app/knowledge-base/playground']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /RAG Retrieval Playground/i }),
    ).toBeInTheDocument();

    // Run default breakdown query
    await user.click(screen.getByRole('button', { name: /Run Simulated Retrieval/i }));

    expect(
      (
        await screen.findAllByText(
          /Follow the approved safety procedure, confirm the vehicle is safely stopped/i,
        )
      ).length,
    ).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByRole('link', { name: /v2\.1/i })[0]).toHaveAttribute(
      'href',
      '/app/knowledge-base/documents/DOC-101',
    );

    // Check Missing Knowledge Fallback preset
    await user.click(screen.getByRole('button', { name: /Missing Knowledge Fallback Test/i }));
    await user.click(screen.getByRole('button', { name: /Run Simulated Retrieval/i }));

    expect(
      await screen.findByText(
        /Insufficient information in the selected knowledge sources\. Human review is required\./i,
      ),
    ).toBeInTheDocument();
  });

  it('enforces published-only retrieval and respects Voice Agent attached KB permissions', () => {
    const kbState = useKnowledgeBaseStore.getState();

    // Query specifically for text inside unpublished draft DOC-108 with publishedOnly=true
    const draftBlocked = executeSimulatedRetrieval({
      query: {
        id: 'RET-UNPUB',
        workspaceId: 'ws-primary',
        question: 'brake linings 10000 kilometers monsoon',
        knowledgeBaseId: 'KB-109',
        agentId: 'None',
        language: 'All',
        categoryFilter: 'All',
        topK: 4,
        minScore: 0.25,
        searchStrategy: 'Keyword search',
        publishedOnly: true,
        requireCitations: true,
        requestedAt: '14:00',
      },
      knowledgeBases: kbState.knowledgeBases,
      documents: kbState.documents,
      chunks: kbState.chunks,
    });

    expect(draftBlocked.status).toBe('Insufficient Knowledge');
    expect(draftBlocked.filteredOutUnpublishedCount).toBeGreaterThan(0);

    // Depot agent agt-depot-03 only attached to KB-105 & KB-107, so breakdown query returns insufficient
    const depotMapping = kbState.agentMappings.find((m) => m.agentId === 'agt-depot-03');
    const agentScoped = executeSimulatedRetrieval({
      query: {
        id: 'RET-AGT',
        workspaceId: 'ws-primary',
        question: 'breakdown recovery standby truck',
        knowledgeBaseId: 'All',
        agentId: 'agt-depot-03',
        language: 'All',
        categoryFilter: 'All',
        topK: 4,
        minScore: 0.25,
        searchStrategy: 'Keyword search',
        publishedOnly: true,
        requireCitations: true,
        requestedAt: '14:01',
      },
      knowledgeBases: kbState.knowledgeBases,
      documents: kbState.documents,
      chunks: kbState.chunks,
      agentMapping: depotMapping,
    });

    expect(agentScoped.status).toBe('Insufficient Knowledge');
  });

  it('executes Knowledge Base Lookup nodes cleanly inside Task 15 Workflow Simulation', () => {
    const baseWf = INITIAL_WORKFLOWS[0];
    const kbWorkflow: Workflow = {
      ...baseWf,
      id: 'WF-KB-TEST',
      nodes: [
        {
          id: 'n-t',
          type: 'trigger',
          position: { x: 0, y: 0 },
          data: {
            label: 'Trigger Breakdown',
            subtitle: 'Manual',
            category: 'Triggers',
            nodeKind: 'trigger',
            config: {
              triggerType: 'Manual Trigger',
              region: 'Tamil Nadu',
              samplePayloadJson: '{"vehicleReg":"KA-01-FB-2041"}',
            },
            outputPreviewJson: '{}',
          },
        },
        {
          id: 'n-kb',
          type: 'aiIntelligence',
          position: { x: 240, y: 0 },
          data: {
            label: 'Knowledge Base Lookup',
            subtitle: 'Query Breakdown SOP',
            category: 'AI Intelligence',
            nodeKind: 'aiIntelligence',
            config: {
              aiOperation: 'Knowledge Base Lookup',
              kbId: 'KB-103',
              kbQueryExpression: 'vehicle breaks down safety procedure dispatcher',
              kbTopK: 2,
              kbRequireCitations: true,
            },
            outputPreviewJson: '{}',
          },
        },
        {
          id: 'n-e',
          type: 'end',
          position: { x: 480, y: 0 },
          data: {
            label: 'End Workflow',
            subtitle: 'Completed',
            category: 'Flow Control',
            nodeKind: 'end',
            config: { flowMode: 'End Workflow', endOutcome: 'Completed' },
            outputPreviewJson: '{}',
          },
        },
      ],
      edges: [
        { id: 'e1', source: 'n-t', target: 'n-kb' },
        { id: 'e2', source: 'n-kb', target: 'n-e' },
      ],
    };

    const exec = startDeterministicWorkflowSimulation({
      workflow: kbWorkflow,
      triggerPayloadJson: '{"vehicleReg":"KA-01-FB-2041"}',
      isolatedTestRun: true,
    });

    expect(exec.status).toBe('Completed');
    const kbExec = exec.nodeExecutions.find((n) => n.nodeId === 'n-kb');
    expect(kbExec?.outputJson).toContain('Grounded Match');
    expect(kbExec?.outputJson).toContain('CHK-101-2');
  });
});
