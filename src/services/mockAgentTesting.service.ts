import { TEST_SCENARIOS } from '@/data/agentScenarios.mock';
import { BUSINESS_TOOLS_REGISTRY } from '@/data/businessTools.mock';
import type { BusinessToolId, ToolExecution, ToolExecutionStatus } from '@/types/agentTool.types';
import type {
  ConversationMessage,
  TestScenario,
  TestScenarioId,
  TestScenarioStep,
} from '@/types/agentTest.types';
import type { VoiceLanguage } from '@/types/onboarding.types';
import type { VoiceAgent } from '@/types/voiceAgent.types';

export interface SimulatedToolRunResponse {
  status: ToolExecutionStatus;
  outputJson: string;
  durationMs: number;
  note: string;
}

export const mockAgentTestingService = {
  getScenarioSteps(
    scenarioId: TestScenarioId,
    language: VoiceLanguage,
    agent: VoiceAgent,
  ): ReadonlyArray<TestScenarioStep> {
    const scenario: TestScenario =
      TEST_SCENARIOS.find((s) => s.id === scenarioId) ?? TEST_SCENARIOS[0];
    const baseSteps = scenario.stepsByLanguage[language] ?? scenario.defaultSteps;

    // Respect enabled tools: if a scenario step references a disabled tool, mark it Failed with explicit notice
    const enabled = new Set(agent.config.enabledToolIds);
    return baseSteps.map((step) => {
      if (!step.toolExecution) return step;
      if (enabled.has(step.toolExecution.toolName)) {
        return step;
      }
      const blockedTool: ToolExecution = {
        ...step.toolExecution,
        status: 'Failed',
        outputResult: {
          error: 'TOOL_DISABLED_FOR_AGENT',
          toolName: step.toolExecution.toolName,
        },
        operationalSummary: `${step.toolExecution.toolName} is disabled on this agent; manual escalation required.`,
      };
      return {
        ...step,
        toolExecution: blockedTool,
      };
    });
  },

  simulateSingleToolExecution(
    toolId: BusinessToolId,
    rawInputJson: string,
  ): SimulatedToolRunResponse {
    const tool = BUSINESS_TOOLS_REGISTRY.find((t) => t.id === toolId);
    if (!tool) {
      return {
        status: 'Failed',
        outputJson: '{\n  "error": "UNKNOWN_TOOL"\n}',
        durationMs: 45,
        note: 'Tool not registered.',
      };
    }

    try {
      JSON.parse(rawInputJson);
    } catch {
      return {
        status: 'Failed',
        outputJson: '{\n  "error": "INVALID_JSON_INPUT"\n}',
        durationMs: 25,
        note: 'Input payload must be valid JSON.',
      };
    }

    return {
      status: tool.requiresApproval ? 'Awaiting approval' : 'Succeeded',
      outputJson: tool.sampleOutputJson,
      durationMs: 135,
      note: tool.requiresApproval
        ? 'High-impact action paused in Awaiting approval (mandatory safety safeguard).'
        : 'Simulated fixture output returned cleanly.',
    };
  },

  generateDeterministicUserReply(params: {
    userText: string;
    agent: VoiceAgent;
    language: VoiceLanguage;
  }): { message: ConversationMessage; toolExecution?: ToolExecution } {
    const lower = params.userText.toLowerCase();
    const nowLabel = 'Live Sim';

    if (lower.includes('breakdown') || lower.includes('stopped') || lower.includes('overheat')) {
      return {
        message: {
          id: `usr-rep-${Date.now()}`,
          speaker: 'Agent',
          timestamp: nowLabel,
          language: params.language,
          text: `${params.agent.name}: Confirm you are parked safely. I have drafted incident INC-SIM and queued human recovery approval before any vehicle dispatch.`,
        },
        toolExecution: {
          id: `sim-te-${Date.now()}`,
          toolName: 'request_human_approval',
          timestamp: nowLabel,
          durationMs: 145,
          status: 'Awaiting approval',
          relatedEntity: 'INC-SIM · APR-SIM',
          requiresApproval: true,
          inputParams: { trigger: 'User simulated breakdown message' },
          outputResult: { status: 'Awaiting approval' },
          operationalSummary:
            'High-impact recovery action queued for mandatory human confirmation.',
        },
      };
    }

    if (lower.includes('eta') || lower.includes('delay') || lower.includes('late')) {
      return {
        message: {
          id: `usr-rep-${Date.now()}`,
          speaker: 'Agent',
          timestamp: nowLabel,
          language: params.language,
          text: `${params.agent.name}: Checked simulated shipment status. Revised ETA calculated cleanly; customer notification advisory prepared.`,
        },
        toolExecution: {
          id: `sim-te-${Date.now()}`,
          toolName: 'calculate_revised_eta',
          timestamp: nowLabel,
          durationMs: 120,
          status: 'Succeeded',
          relatedEntity: 'SHP-4819',
          requiresApproval: false,
          inputParams: { query: params.userText.slice(0, 60) },
          outputResult: { revisedEta: '17:30 IST' },
          operationalSummary: 'Simulated revised ETA retrieved from corridor status fixture.',
        },
      };
    }

    return {
      message: {
        id: `usr-rep-${Date.now()}`,
        speaker: 'Agent',
        timestamp: nowLabel,
        language: params.language,
        text: `${params.agent.name} (${params.language} Simulation): Received "${params.userText.trim()}". Response generated deterministically according to configured workflow rules.`,
      },
    };
  },
};
