import type { VoiceCall } from '@/types/call.types';
import type { ToolExecution } from '@/types/agentTool.types';
import type { VoiceLanguage } from '@/types/onboarding.types';

export function formatDurationClock(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export interface ConversationAnalyticsSummary {
  totalConversations: number;
  activeConversations: number;
  completedConversations: number;
  failedConversations: number;
  aiResolutionRatePct: number;
  humanEscalationRatePct: number;
  avgDurationSec: number;
  avgLatencyMs: number;
  toolSuccessRatePct: number;
  approvalFrequencyPct: number;

  dailyVolumeSeries: ReadonlyArray<{ date: string; calls: number; resolvedByAi: number }>;
  outcomeSeries: ReadonlyArray<{ outcome: string; count: number }>;
  directionSeries: ReadonlyArray<{ direction: string; count: number }>;
  languageSeries: ReadonlyArray<{ language: string; count: number }>;
  agentPerformanceSeries: ReadonlyArray<{ agent: string; calls: number; aiResolved: number }>;
  purposeSeries: ReadonlyArray<{ purpose: string; count: number }>;
  escalationTrendSeries: ReadonlyArray<{
    period: string;
    escalated: number;
    avgDurationSec: number;
  }>;
}

const SENSITIVE_PARAM_KEYS = new Set([
  'pinlast4',
  'pin',
  'phone',
  'phonenumber',
  'mobile',
  'passcode',
  'license',
  'email',
]);

export function redactSensitiveToolFields(
  payload: Record<string, string | number | boolean> | null,
): Record<string, string | number | boolean> | null {
  if (!payload) return null;
  const sanitized: Record<string, string | number | boolean> = {};
  Object.entries(payload).forEach(([key, val]) => {
    if (SENSITIVE_PARAM_KEYS.has(key.toLowerCase())) {
      sanitized[key] = '[REDACTED_DEMO]';
    } else {
      sanitized[key] = val;
    }
  });
  return sanitized;
}

export function sanitizeToolExecutionForDisplay(exec: ToolExecution): ToolExecution {
  return {
    ...exec,
    inputParams: redactSensitiveToolFields(exec.inputParams) ?? {},
    outputResult: redactSensitiveToolFields(exec.outputResult),
  };
}

/**
 * Neutralizes CSV formula injection (=, +, -, @, tab, CR) cleanly on exported demo tables.
 */
export function sanitizeCsvCell(raw: string | number | null | undefined): string {
  const str = String(raw ?? '');
  const trimmedStart = str.replace(/^[\s]+/, '');
  const needsFormulaGuard = /^[=+\-@\t\r]/.test(trimmedStart) || /^[=+\-@\t\r]/.test(str);
  const safe = needsFormulaGuard ? `'${str}` : str;
  const escaped = safe.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function buildConversationsCsv(calls: ReadonlyArray<VoiceCall>): string {
  const headers = [
    'Conversation ID',
    'Caller Name',
    'Voice Agent',
    'Call Direction',
    'Language',
    'Call Purpose',
    'Duration (sec)',
    'Call Status',
    'Resolution Outcome',
    'Related Shipment',
    'Related Incident',
    'Call Date (Simulated)',
  ];

  const rows = calls.map((call) =>
    [
      call.id,
      call.callerName,
      call.agentName,
      call.direction,
      call.language,
      call.purpose,
      call.durationSec,
      call.status,
      call.resolutionOutcome,
      call.relatedShipmentId,
      call.relatedIncidentId ?? 'None',
      call.metadata.callDateIso,
    ]
      .map(sanitizeCsvCell)
      .join(','),
  );

  return [headers.map(sanitizeCsvCell).join(','), ...rows].join('\n');
}

export function triggerCsvDownload(csvText: string, filename: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
}

export function isActiveLiveStatus(status: VoiceCall['status']): boolean {
  return (
    status === 'Queued' ||
    status === 'Ringing' ||
    status === 'Connected' ||
    status === 'In progress' ||
    status === 'On hold' ||
    status === 'Human takeover requested' ||
    status === 'Transferred'
  );
}

export function computeConversationAnalytics(
  calls: ReadonlyArray<VoiceCall>,
): ConversationAnalyticsSummary {
  const total = calls.length;
  const active = calls.filter((c) => isActiveLiveStatus(c.status)).length;
  const completed = calls.filter((c) => c.status === 'Completed').length;
  const failed = calls.filter((c) => c.status === 'Failed').length;

  const aiResolved = calls.filter((c) => c.resolutionOutcome === 'Resolved by AI').length;
  const escalated = calls.filter(
    (c) => c.metadata.escalationIndicator || c.resolutionOutcome === 'Escalated',
  ).length;

  const aiResolutionRatePct = total > 0 ? Math.round((aiResolved / total) * 100) : 0;
  const humanEscalationRatePct = total > 0 ? Math.round((escalated / total) * 100) : 0;

  const avgDurationSec =
    total > 0 ? Math.round(calls.reduce((sum, c) => sum + c.durationSec, 0) / total) : 0;
  const avgLatencyMs =
    total > 0
      ? Math.round(calls.reduce((sum, c) => sum + c.metadata.simulatedLatencyMs, 0) / total)
      : 0;

  const allTools = calls.flatMap((c) => c.toolExecutions);
  const succeededTools = allTools.filter((t) => t.status === 'Succeeded').length;
  const approvalTools = allTools.filter((t) => t.requiresApproval).length;
  const toolSuccessRatePct =
    allTools.length > 0 ? Math.round((succeededTools / allTools.length) * 100) : 100;
  const approvalFrequencyPct =
    allTools.length > 0 ? Math.round((approvalTools / allTools.length) * 100) : 0;

  const dateGroups = new Map<string, { calls: number; resolvedByAi: number }>();
  calls.forEach((c) => {
    const key = c.metadata.callDateIso;
    const prev = dateGroups.get(key) ?? { calls: 0, resolvedByAi: 0 };
    dateGroups.set(key, {
      calls: prev.calls + 1,
      resolvedByAi: prev.resolvedByAi + (c.resolutionOutcome === 'Resolved by AI' ? 1 : 0),
    });
  });
  const dailyVolumeSeries = Array.from(dateGroups.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, counts]) => ({ date, ...counts }));

  const outcomes = [
    'Resolved by AI',
    'Human assisted',
    'Escalated',
    'Pending approval',
    'Unresolved',
    'Failed',
  ] as const;
  const outcomeSeries = outcomes
    .map((outcome) => ({
      outcome,
      count: calls.filter((c) => c.resolutionOutcome === outcome).length,
    }))
    .filter((o) => o.count > 0);

  const directions = ['Inbound', 'Outbound', 'Browser simulation'] as const;
  const directionSeries = directions.map((direction) => ({
    direction,
    count: calls.filter((c) => c.direction === direction).length,
  }));

  const languages: ReadonlyArray<VoiceLanguage> = ['English', 'Tamil', 'Hindi', 'Kannada'];
  const languageSeries = languages.map((language) => ({
    language,
    count: calls.filter((c) => c.language === language).length,
  }));

  const agentMap = new Map<string, { calls: number; aiResolved: number }>();
  calls.forEach((c) => {
    const prev = agentMap.get(c.agentName) ?? { calls: 0, aiResolved: 0 };
    agentMap.set(c.agentName, {
      calls: prev.calls + 1,
      aiResolved: prev.aiResolved + (c.resolutionOutcome === 'Resolved by AI' ? 1 : 0),
    });
  });
  const agentPerformanceSeries = Array.from(agentMap.entries()).map(([agent, stats]) => ({
    agent,
    ...stats,
  }));

  const purposeMap = new Map<string, number>();
  calls.forEach((c) => {
    purposeMap.set(c.purpose, (purposeMap.get(c.purpose) ?? 0) + 1);
  });
  const purposeSeries = Array.from(purposeMap.entries()).map(([purpose, count]) => ({
    purpose,
    count,
  }));

  const escalationTrendSeries = dailyVolumeSeries.map((pt) => {
    const dayCalls = calls.filter((c) => c.metadata.callDateIso === pt.date);
    const dayEsc = dayCalls.filter((c) => c.metadata.escalationIndicator).length;
    const dayAvg =
      dayCalls.length > 0
        ? Math.round(dayCalls.reduce((s, c) => s + c.durationSec, 0) / dayCalls.length)
        : 0;
    return {
      period: pt.date,
      escalated: dayEsc,
      avgDurationSec: dayAvg,
    };
  });

  return {
    totalConversations: total,
    activeConversations: active,
    completedConversations: completed,
    failedConversations: failed,
    aiResolutionRatePct,
    humanEscalationRatePct,
    avgDurationSec,
    avgLatencyMs,
    toolSuccessRatePct,
    approvalFrequencyPct,
    dailyVolumeSeries,
    outcomeSeries,
    directionSeries,
    languageSeries,
    agentPerformanceSeries,
    purposeSeries,
    escalationTrendSeries,
  };
}
