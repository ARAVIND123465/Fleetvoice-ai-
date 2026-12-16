import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { mockAgentTestingService } from '@/services/mockAgentTesting.service';
import { useVoiceAgentsStore } from '@/stores/voiceAgents.store';
import type { ToolExecution } from '@/types/agentTool.types';
import type {
  ConversationMessage,
  SimulationPlaybackState,
  TestScenarioId,
  TestScenarioStep,
} from '@/types/agentTest.types';
import type { VoiceLanguage } from '@/types/onboarding.types';
import type { VoiceAgent } from '@/types/voiceAgent.types';

export function useAgentSimulation(params: {
  agent: VoiceAgent;
  scenarioId: TestScenarioId;
  language: VoiceLanguage;
}) {
  const { agent, scenarioId, language } = params;
  const recordTestRun = useVoiceAgentsStore((s) => s.recordTestRun);

  const [playbackState, setPlaybackState] = useState<SimulationPlaybackState>('idle');
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [toolExecutions, setToolExecutions] = useState<ToolExecution[]>([]);
  const [outcomeSummary, setOutcomeSummary] = useState<string>('Ready to start simulated test.');

  const timerRef = useRef<number | null>(null);
  const recordedCurrentRunRef = useRef<boolean>(false);
  const activeKey = `${agent.id}:${scenarioId}:${language}`;
  const prevKeyRef = useRef<string>(activeKey);
  const messagesRef = useRef<ConversationMessage[]>(messages);
  const toolsRef = useRef<ToolExecution[]>(toolExecutions);

  messagesRef.current = messages;
  toolsRef.current = toolExecutions;

  const steps: ReadonlyArray<TestScenarioStep> = useMemo(
    () => mockAgentTestingService.getScenarioSteps(scenarioId, language, agent),
    [scenarioId, language, agent],
  );

  const clearScheduledTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const resetTest = useCallback(() => {
    clearScheduledTimer();
    recordedCurrentRunRef.current = false;
    setPlaybackState('idle');
    setStepIndex(0);
    setMessages([]);
    setToolExecutions([]);
    setOutcomeSummary('Simulation reset. Press Start Test to run scenario.');
  }, [clearScheduledTimer]);

  // Unified effect: reset on scenario/language/agent switch, otherwise progress running steps
  useEffect(() => {
    if (prevKeyRef.current !== activeKey) {
      prevKeyRef.current = activeKey;
      resetTest();
      return undefined;
    }

    if (playbackState !== 'running') return undefined;

    if (stepIndex >= steps.length) {
      setPlaybackState('completed');
      const currentTools = toolsRef.current;
      const currentMessages = messagesRef.current;
      const hasFailedTool = currentTools.some((t) => t.status === 'Failed');
      const hasApprovalOrEscalation = currentTools.some(
        (t) =>
          t.status === 'Awaiting approval' ||
          t.status === 'Rejected' ||
          t.toolName === 'escalate_to_dispatcher',
      );
      const finalStatus = hasFailedTool
        ? 'Failed'
        : hasApprovalOrEscalation
          ? 'Escalated'
          : 'Completed';
      const summaryText = `Simulated run ${finalStatus.toLowerCase()} with ${currentTools.length} tool event(s).`;
      setOutcomeSummary(summaryText);

      if (!recordedCurrentRunRef.current) {
        recordedCurrentRunRef.current = true;
        window.setTimeout(() => {
          recordTestRun({
            id: `tst-live-${Date.now()}`,
            agentId: agent.id,
            workspaceId: agent.workspaceId,
            scenarioId,
            scenarioTitle: scenarioId,
            language,
            startedAt: 'Just now (Simulated)',
            durationSec: 12 + steps.length * 3,
            avgLatencyMs: 380,
            status: finalStatus,
            messages: currentMessages,
            toolExecutions: currentTools,
            operationalOutcome: summaryText,
          });
        }, 0);
      }
      return undefined;
    }

    const currentStep = steps[stepIndex];
    timerRef.current = window.setTimeout(() => {
      if (currentStep.message) {
        setMessages((prev) => [...prev, currentStep.message!]);
      }
      if (currentStep.toolExecution) {
        setToolExecutions((prev) => [...prev, currentStep.toolExecution!]);
      }
      setStepIndex((idx) => idx + 1);
    }, 280);

    return () => {
      clearScheduledTimer();
    };
  }, [
    activeKey,
    resetTest,
    playbackState,
    stepIndex,
    steps,
    agent.id,
    agent.workspaceId,
    scenarioId,
    language,
    recordTestRun,
    clearScheduledTimer,
  ]);

  const startTest = useCallback(() => {
    clearScheduledTimer();
    recordedCurrentRunRef.current = false;
    setStepIndex(0);
    setMessages([]);
    setToolExecutions([]);
    setOutcomeSummary('Running simulated scenario…');
    setPlaybackState('running');
  }, [clearScheduledTimer]);

  const pauseTest = useCallback(() => {
    clearScheduledTimer();
    setPlaybackState('paused');
    setOutcomeSummary('Simulation paused.');
  }, [clearScheduledTimer]);

  const resumeTest = useCallback(() => {
    setOutcomeSummary('Resumed simulated scenario…');
    setPlaybackState('running');
  }, []);

  const replayTest = useCallback(() => {
    startTest();
  }, [startTest]);

  const endTest = useCallback(() => {
    clearScheduledTimer();
    setPlaybackState('ended');
    setOutcomeSummary('Test session ended manually by operator.');
  }, [clearScheduledTimer]);

  const sendCustomMessage = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      const callerMsg: ConversationMessage = {
        id: `usr-msg-${Date.now()}`,
        speaker: 'Caller',
        timestamp: 'Live Sim',
        language,
        text: trimmed,
      };
      const reply = mockAgentTestingService.generateDeterministicUserReply({
        userText: trimmed,
        agent,
        language,
      });
      setMessages((prev) => [...prev, callerMsg, reply.message]);
      if (reply.toolExecution) {
        setToolExecutions((prev) => [...prev, reply.toolExecution!]);
      }
    },
    [agent, language],
  );

  const resolvePendingApproval = useCallback(
    (executionId: string, decision: 'Approved' | 'Rejected') => {
      setToolExecutions((prev) =>
        prev.map((te) => {
          if (te.id !== executionId) return te;
          return {
            ...te,
            status: decision === 'Approved' ? 'Succeeded' : 'Rejected',
            outputResult: {
              ...(te.outputResult ?? {}),
              decision,
              handledBy: 'Simulated Operator',
            },
            operationalSummary:
              decision === 'Approved'
                ? `Simulated human approval granted for ${te.toolName}.`
                : `Human approval rejected for ${te.toolName}; action aborted.`,
          };
        }),
      );
    },
    [],
  );

  return {
    playbackState,
    messages,
    toolExecutions,
    outcomeSummary,
    startTest,
    pauseTest,
    resumeTest,
    replayTest,
    resetTest,
    endTest,
    sendCustomMessage,
    resolvePendingApproval,
  };
}
