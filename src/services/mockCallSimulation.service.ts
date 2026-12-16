import {
  DETERMINISTIC_CALL_SCENARIOS,
  type CallSimulationScenarioKey,
} from '@/data/callScenarios.mock';
import type { LiveCallStatus, VoiceCall } from '@/types/call.types';
import type { VoiceLanguage } from '@/types/onboarding.types';

export const mockCallSimulationService = {
  createDemoVoiceCall(params: {
    workspaceId: string;
    scenarioKey?: CallSimulationScenarioKey;
    language?: VoiceLanguage;
  }): VoiceCall {
    const scenario =
      DETERMINISTIC_CALL_SCENARIOS.find((s) => s.key === params.scenarioKey) ??
      DETERMINISTIC_CALL_SCENARIOS[0];
    const lang = params.language ?? scenario.defaultLanguage;
    const id = `call-sim-${Date.now().toString().slice(-4)}`;

    return {
      id,
      workspaceId: params.workspaceId,
      agentId: 'agt-checkin-02',
      agentName: scenario.agentName,
      callerName: scenario.callerName,
      callerRole: scenario.callerRole,
      language: lang,
      direction: 'Browser simulation',
      purpose: scenario.purpose,
      status: 'Ringing',
      resolutionOutcome: 'Unresolved',
      durationSec: 4,
      relatedShipmentId: scenario.shipmentId,
      relatedIncidentId: scenario.key === 'vehicle-breakdown' ? 'INC-904' : null,
      relatedVehicleReg: scenario.vehicleReg,
      metadata: {
        startTimeLabel: 'Just now (Sim)',
        callDateIso: '2026-12-16',
        simulatedLatencyMs: 360,
        priority: scenario.key === 'vehicle-breakdown' ? 'Critical' : 'Normal',
        escalationIndicator:
          scenario.key === 'vehicle-breakdown' || scenario.key === 'human-escalation',
        regionLabel: 'Simulated Demo Corridor',
      },
      recording: {
        id: `rec-${id}`,
        durationSec: 4,
        consentStatus: 'Automated Consent Played (Simulated)',
        simulationModeLabel: 'Simulated timeline playback (no audio file uploaded)',
        timelineMarkers: [{ label: 'Demo call initiated', seconds: 1 }],
      },
      summary: {
        purpose: scenario.purpose,
        mainIssue: `Simulated demo call (${scenario.title}).`,
        informationCollected: [],
        driverVerificationStatus: 'Not Required',
        shipmentId: scenario.shipmentId,
        actionsProposed: [],
        actionsSucceeded: [],
        actionsAwaitingApproval: [],
        actionsFailed: [],
        escalationReason: null,
        finalOutcome: 'Simulated call in progress.',
        recommendedFollowUp: 'Inspect tool timeline upon completion.',
      },
      transcript: [...scenario.messages],
      toolExecutions: [...scenario.tools],
      escalation: {
        status: 'None',
        assignedOperator: 'Unassigned',
        reason: '',
        requestedAt: null,
        timeline: [],
      },
      notes: [],
    };
  },

  computeNextCallTick(call: VoiceCall, tick: number): VoiceCall {
    let nextStatus: LiveCallStatus = call.status;
    if (call.status === 'Queued') nextStatus = 'Ringing';
    else if (call.status === 'Ringing') nextStatus = 'Connected';
    else if (call.status === 'Connected') nextStatus = 'In progress';
    else if (call.status === 'In progress' && tick % 6 === 0 && call.id.startsWith('call-sim-')) {
      nextStatus = 'Completed';
    }

    const nextDuration = call.durationSec + 2;
    return {
      ...call,
      status: nextStatus,
      durationSec: nextDuration,
      recording: {
        ...call.recording,
        durationSec: nextDuration,
      },
      summary:
        nextStatus === 'Completed'
          ? {
              ...call.summary,
              finalOutcome: 'Simulated call completed cleanly.',
            }
          : call.summary,
      resolutionOutcome:
        nextStatus === 'Completed' && call.resolutionOutcome === 'Unresolved'
          ? 'Resolved by AI'
          : call.resolutionOutcome,
    };
  },
};
