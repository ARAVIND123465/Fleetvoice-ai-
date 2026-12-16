import { useState, type FormEvent } from 'react';
import { Pause, Play, RotateCcw, Send, Square } from 'lucide-react';
import { TEST_SCENARIOS } from '@/data/agentScenarios.mock';
import { useAgentSimulation } from '@/hooks';
import type { TestScenarioId } from '@/types/agentTest.types';
import type { VoiceLanguage } from '@/types/onboarding.types';
import type { VoiceAgent } from '@/types/voiceAgent.types';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { ConversationTranscript } from './ConversationTranscript';
import { ToolExecutionTimeline } from './ToolExecutionTimeline';
import { VoiceWaveform } from './VoiceWaveform';

interface TestingPlaygroundProps {
  agents: ReadonlyArray<VoiceAgent>;
  initialAgent: VoiceAgent;
  onSelectAgent?: (agentId: string) => void;
}

export function TestingPlayground({
  agents,
  initialAgent,
  onSelectAgent,
}: TestingPlaygroundProps): JSX.Element {
  const [selectedAgentId, setSelectedAgentId] = useState<string>(initialAgent.id);
  const activeAgent = agents.find((a) => a.id === selectedAgentId) ?? initialAgent;

  const [scenarioId, setScenarioId] = useState<TestScenarioId>('salem-breakdown');
  const [language, setLanguage] = useState<VoiceLanguage>(activeAgent.config.voice.defaultLanguage);
  const [customInput, setCustomInput] = useState<string>('');

  const activeScenario = TEST_SCENARIOS.find((s) => s.id === scenarioId) ?? TEST_SCENARIOS[0];

  const {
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
  } = useAgentSimulation({
    agent: activeAgent,
    scenarioId,
    language,
  });

  const handleSendText = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (!customInput.trim()) return;
    sendCustomMessage(customInput);
    setCustomInput('');
  };

  return (
    <div className="dark-surface rounded-card border border-navy bg-navy p-5 text-frost shadow-xl sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-frost/15 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-xl font-semibold text-frost">
              Interactive Voice Testing Playground
            </h2>
            <StatusBadge tone="coral">Simulated Environment</StatusBadge>
          </div>
          <p className="mt-1 text-xs text-powder">
            Deterministic scenario testing &amp; tool inspection. No real LLM or telephony service
            is called.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full border border-frost/15 bg-surface/10 px-3 py-1 font-semibold text-powder">
            Agent Status: {playbackState.toUpperCase()}
          </span>
          <span className="rounded-full border border-frost/15 bg-surface/10 px-3 py-1 font-mono font-semibold text-frost">
            Latency: ~{activeScenario.simulatedLatencyMs}ms (Sim)
          </span>
        </div>
      </div>

      {/* Controls Row */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor="pg-agent" className="block text-[11px] font-bold uppercase text-powder">
            Select Agent
          </label>
          <select
            id="pg-agent"
            value={activeAgent.id}
            onChange={(e) => {
              setSelectedAgentId(e.target.value);
              onSelectAgent?.(e.target.value);
            }}
            className="mt-1 min-h-[38px] w-full rounded-xl border border-frost/20 bg-navy-mid px-3 text-xs font-semibold text-frost"
          >
            {agents.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} ({a.status})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="pg-scenario"
            className="block text-[11px] font-bold uppercase text-powder"
          >
            Test Scenario
          </label>
          <select
            id="pg-scenario"
            value={scenarioId}
            onChange={(e) => setScenarioId(e.target.value as TestScenarioId)}
            className="mt-1 min-h-[38px] w-full rounded-xl border border-frost/20 bg-navy-mid px-3 text-xs font-semibold text-frost"
          >
            {TEST_SCENARIOS.map((sc) => (
              <option key={sc.id} value={sc.id}>
                {sc.title}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="pg-language"
            className="block text-[11px] font-bold uppercase text-powder"
          >
            Language
          </label>
          <select
            id="pg-language"
            value={language}
            onChange={(e) => setLanguage(e.target.value as VoiceLanguage)}
            className="mt-1 min-h-[38px] w-full rounded-xl border border-frost/20 bg-navy-mid px-3 text-xs font-semibold text-frost"
          >
            {(['English', 'Tamil', 'Hindi', 'Kannada'] as const).map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Playback Controls + Waveform */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-frost/15 bg-surface/5 p-3">
        <div className="flex flex-wrap items-center gap-2">
          {playbackState === 'idle' ||
          playbackState === 'completed' ||
          playbackState === 'ended' ? (
            <button
              type="button"
              onClick={startTest}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-coral px-3.5 text-xs font-bold text-navy hover:bg-coral-deep hover:text-frost"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{playbackState === 'completed' ? 'Start Again' : 'Start Test'}</span>
            </button>
          ) : playbackState === 'running' ? (
            <button
              type="button"
              onClick={pauseTest}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-powder px-3.5 text-xs font-bold text-navy"
            >
              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Pause</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={resumeTest}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-coral px-3.5 text-xs font-bold text-navy"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Resume</span>
            </button>
          )}

          <button
            type="button"
            onClick={replayTest}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-frost/20 px-3 text-xs font-semibold text-frost hover:bg-surface/10"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Replay</span>
          </button>

          <button
            type="button"
            onClick={resetTest}
            className="min-h-[36px] rounded-xl border border-frost/20 px-3 text-xs font-semibold text-powder hover:text-frost"
          >
            Reset
          </button>

          <button
            type="button"
            onClick={endTest}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-coral/40 px-3 text-xs font-semibold text-coral hover:bg-coral/15"
          >
            <Square className="h-3 w-3" aria-hidden="true" />
            <span>End Test</span>
          </button>
        </div>

        <div className="min-w-[180px] flex-1">
          <VoiceWaveform active={playbackState === 'running'} />
        </div>
      </div>

      {/* Transcript + Tool Execution Timeline Split */}
      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-powder">
            Simulated Transcript
          </h3>
          <div className="max-h-[340px] overflow-y-auto pr-1">
            <ConversationTranscript messages={messages} />
          </div>

          <form onSubmit={handleSendText} className="flex gap-2">
            <input
              type="text"
              aria-label="Send simulated text message"
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              placeholder="Simulate driver or customer text reply…"
              className="min-h-[38px] flex-1 rounded-xl border border-frost/20 bg-navy-mid px-3 text-xs text-frost placeholder:text-powder/60"
            />
            <button
              type="submit"
              className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-powder px-3.5 text-xs font-bold text-navy hover:bg-frost"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Send</span>
            </button>
          </form>
        </div>

        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-powder">
            Tool Execution Inspector
          </h3>
          <div className="max-h-[340px] overflow-y-auto pr-1">
            <ToolExecutionTimeline
              executions={toolExecutions}
              onResolveApproval={resolvePendingApproval}
            />
          </div>

          <div className="rounded-xl border border-frost/15 bg-surface/5 p-3 text-xs">
            <strong className="block text-powder">Operational Outcome Summary</strong>
            <p className="mt-0.5 text-frost">{outcomeSummary}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
