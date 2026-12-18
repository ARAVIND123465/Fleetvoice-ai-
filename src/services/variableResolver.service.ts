import type { WorkflowCondition } from '@/types/workflowNode.types';

const SENSITIVE_KEY_PATTERN = /pin|phone|license|token|secret|password/i;

export function buildExecutionContextMap(
  payloadJson: string,
  extraValues?: Record<string, string | number | boolean>,
): Record<string, string | number | boolean> {
  const ctx: Record<string, string | number | boolean> = {
    'shipment.id': 'SHP-4812',
    'shipment.status': 'Delayed',
    'shipment.eta': '16:15 IST (+95m)',
    'shipment.delayMinutes': 95,
    'driver.id': 'DRV-104',
    'driver.preferredLanguage': 'Tamil',
    'driver.verified': true,
    'vehicle.registrationNumber': 'KA-01-FB-2041',
    'vehicle.replacementAvailable': true,
    'incident.severity': 'Critical',
    'approval.status': 'Pending',
    'warehouse.waitingMinutes': 46,
    'delivery.quantityMatched': true,
  };

  try {
    const parsed: unknown = JSON.parse(payloadJson || '{}');
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const record = parsed as Record<string, unknown>;
      Object.entries(record).forEach(([key, val]) => {
        if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
          ctx[key] = val;
          if (key === 'shipmentId') ctx['shipment.id'] = val;
          if (key === 'vehicleReg') ctx['vehicle.registrationNumber'] = val;
          if (key === 'driverId') ctx['driver.id'] = val;
          if (key === 'language') ctx['driver.preferredLanguage'] = val;
          if (key === 'replacementAvailable') ctx['vehicle.replacementAvailable'] = Boolean(val);
          if (key === 'waitingMinutes') ctx['warehouse.waitingMinutes'] = Number(val) || 0;
          if (key === 'quantityMatched') ctx['delivery.quantityMatched'] = Boolean(val);
        }
      });
    }
  } catch {
    // Fallback to safe defaults when malformed JSON payload entered
  }

  if (extraValues) {
    Object.entries(extraValues).forEach(([k, v]) => {
      ctx[k] = v;
    });
  }

  return ctx;
}

export function resolveSafeVariables(
  template: string,
  context: Readonly<Record<string, string | number | boolean>>,
  defaultFallback = '',
): string {
  return template.replace(/\{\{\s*([a-zA-Z0-9_.]+)\s*\}\}/g, (_full, token: string) => {
    if (Object.prototype.hasOwnProperty.call(context, token)) {
      return String(context[token]);
    }
    return defaultFallback || `[${token}]`;
  });
}

export function evaluateStructuredCondition(
  condition: WorkflowCondition,
  context: Readonly<Record<string, string | number | boolean>>,
): boolean {
  const raw = Object.prototype.hasOwnProperty.call(context, condition.fieldPath)
    ? context[condition.fieldPath]
    : undefined;

  const strVal = raw === undefined ? '' : String(raw);
  const expected = condition.expectedValue;

  switch (condition.operator) {
    case 'Equals':
      return strVal.toLowerCase() === expected.trim().toLowerCase();
    case 'Not equals':
      return strVal.toLowerCase() !== expected.trim().toLowerCase();
    case 'Greater than': {
      const a = Number(raw);
      const b = Number(expected);
      return Number.isFinite(a) && Number.isFinite(b) && a > b;
    }
    case 'Less than': {
      const a = Number(raw);
      const b = Number(expected);
      return Number.isFinite(a) && Number.isFinite(b) && a < b;
    }
    case 'Contains':
      return strVal.toLowerCase().includes(expected.trim().toLowerCase());
    case 'Is empty':
      return strVal.trim().length === 0;
    case 'Is not empty':
      return strVal.trim().length > 0;
    case 'Boolean true':
      return raw === true || strVal.toLowerCase() === 'true';
    case 'Boolean false':
      return raw === false || strVal.toLowerCase() === 'false';
  }
}

export function sanitizeExecutionJson(rawJson: string): string {
  try {
    const parsed: unknown = JSON.parse(rawJson);
    if (!parsed || typeof parsed !== 'object') return rawJson;
    const scrub = (obj: unknown): unknown => {
      if (Array.isArray(obj)) return obj.map(scrub);
      if (obj && typeof obj === 'object') {
        const next: Record<string, unknown> = {};
        Object.entries(obj as Record<string, unknown>).forEach(([k, v]) => {
          next[k] = SENSITIVE_KEY_PATTERN.test(k) ? '***REDACTED***' : scrub(v);
        });
        return next;
      }
      return obj;
    };
    return JSON.stringify(scrub(parsed), null, 2);
  } catch {
    return rawJson;
  }
}
