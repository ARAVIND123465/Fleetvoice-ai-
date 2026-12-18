import type { AuditEvent, FieldDiffRow } from '@/types/audit.types';

const SENSITIVE_KEY_RE =
  /(password|secret|token|apiKey|api_key|privateKey|credential|pan|cvv|authorization)/i;
const PAN_VALUE_RE = /\b(?:\d[ -]*?){13,19}\b/g;
const EMAIL_RE = /([a-zA-Z0-9._%+-]{2})[a-zA-Z0-9._%+-]*@([a-zA-Z0-9.-]+)/g;
const TOKEN_PREFIX_RE = /\b(sk-|pk_|xoxb-|ghp_|Bearer\s+)[A-Za-z0-9._-]+/gi;

export function redactAuditText(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return '—';
  return trimmed
    .replace(EMAIL_RE, '$1****@$2')
    .replace(TOKEN_PREFIX_RE, '[REDACTED_TOKEN]')
    .replace(PAN_VALUE_RE, '[REDACTED_NUMBER]');
}

export function sanitizeAuditMetadata(
  raw: Record<string, string | number | boolean | undefined>,
): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (v === undefined) continue;
    if (SENSITIVE_KEY_RE.test(k)) {
      result[k] = '[REDACTED]';
    } else {
      result[k] = redactAuditText(String(v));
    }
  }
  return result;
}

export function createAppendOnlyAuditEvent(
  existingEvents: ReadonlyArray<AuditEvent>,
  draft: Omit<
    AuditEvent,
    'id' | 'eventTimestampIso' | 'eventTimestampLabel' | 'sanitizedMetadata'
  > & {
    rawMetadata?: Record<string, string | number | boolean | undefined>;
  },
): { accepted: boolean; duplicateBlocked: boolean; event?: AuditEvent } {
  const dup = existingEvents.some(
    (e) => e.workspaceId === draft.workspaceId && e.idempotencyKey === draft.idempotencyKey,
  );
  if (dup) {
    return { accepted: false, duplicateBlocked: true };
  }

  const now = new Date();
  const id = `AUD-${Date.now().toString().slice(-5)}-${Math.floor(10 + Math.random() * 89)}`;

  const built: AuditEvent = {
    ...draft,
    id,
    eventTimestampIso: now.toISOString(),
    eventTimestampLabel:
      now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' · Live Sim',
    previousValueSummary: redactAuditText(draft.previousValueSummary),
    updatedValueSummary: redactAuditText(draft.updatedValueSummary),
    sanitizedMetadata: sanitizeAuditMetadata(draft.rawMetadata ?? {}),
  };

  Object.freeze(built);
  Object.freeze(built.sanitizedMetadata);
  return { accepted: true, duplicateBlocked: false, event: built };
}

export function computeFieldDiff(
  beforeFields?: Readonly<Record<string, string>>,
  afterFields?: Readonly<Record<string, string>>,
): FieldDiffRow[] {
  const keys = Array.from(
    new Set([...Object.keys(beforeFields ?? {}), ...Object.keys(afterFields ?? {})]),
  );

  return keys.map((field) => {
    const hasBefore = beforeFields && field in beforeFields;
    const hasAfter = afterFields && field in afterFields;
    const beforeVal = hasBefore ? redactAuditText(beforeFields[field]) : '—';
    const afterVal = hasAfter ? redactAuditText(afterFields[field]) : '—';

    if (!hasBefore && hasAfter) {
      return { field, kind: 'added', beforeValue: '—', afterValue: afterVal };
    }
    if (hasBefore && !hasAfter) {
      return { field, kind: 'removed', beforeValue: beforeVal, afterValue: '—' };
    }
    if (beforeVal !== afterVal) {
      return { field, kind: 'modified', beforeValue: beforeVal, afterValue: afterVal };
    }
    return { field, kind: 'unchanged', beforeValue: beforeVal, afterValue: afterVal };
  });
}

export function groupCorrelatedEvents(
  events: ReadonlyArray<AuditEvent>,
  correlationId: string,
): AuditEvent[] {
  return [...events]
    .filter((e) => e.correlationId === correlationId)
    .sort((a, b) => a.eventTimestampIso.localeCompare(b.eventTimestampIso));
}

function escapeCsvCell(value: string | number | undefined): string {
  const str = value === undefined ? '' : String(value);
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function exportAuditEventsToSanitizedCsv(events: ReadonlyArray<AuditEvent>): string {
  const headers = [
    'Event ID',
    'Timestamp (ISO)',
    'Workspace',
    'Actor',
    'Actor Type',
    'Category',
    'Action',
    'Target Resource',
    'Outcome',
    'Severity',
    'Correlation ID',
    'Updated Summary',
  ];

  const rows = events.map((ev) =>
    [
      ev.id,
      ev.eventTimestampIso,
      ev.workspaceId,
      ev.actorDisplayName,
      ev.actorType,
      ev.eventCategory,
      ev.actionType,
      `${ev.targetEntityType}:${ev.targetEntityId}`,
      ev.outcome,
      ev.severity,
      ev.correlationId,
      redactAuditText(ev.updatedValueSummary),
    ]
      .map(escapeCsvCell)
      .join(','),
  );

  return [headers.join(','), ...rows].join('\n');
}
