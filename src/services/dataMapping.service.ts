import type { DataMapping } from '@/types/integration.types';

export interface MappedRecordPreviewResult {
  valid: boolean;
  missingRequiredFields: string[];
  transformedRecord: Record<string, string | number | boolean>;
  error?: string;
}

const ENUM_STATUS_NORMALIZER: Readonly<Record<string, string>> = {
  DELAYED: 'Delayed',
  IN_TRANSIT: 'In transit',
  DELIVERED: 'Delivered',
  BREAKDOWN: 'Breakdown reported',
  SCHEDULED: 'Scheduled',
};

export function applySafeStructuredMappings(
  sampleSourceJson: string,
  mappings: ReadonlyArray<DataMapping>,
): MappedRecordPreviewResult {
  let sourceObj: Record<string, unknown> = {};
  try {
    const parsed: unknown = JSON.parse(sampleSourceJson || '{}');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {
        valid: false,
        missingRequiredFields: [],
        transformedRecord: {},
        error: 'Sample external payload must be a JSON object.',
      };
    }
    sourceObj = parsed as Record<string, unknown>;
  } catch (err) {
    return {
      valid: false,
      missingRequiredFields: [],
      transformedRecord: {},
      error: err instanceof Error ? err.message : 'Invalid source JSON.',
    };
  }

  const transformed: Record<string, string | number | boolean> = {};
  const missingRequired: string[] = [];

  for (const map of mappings) {
    const rawVal = Object.prototype.hasOwnProperty.call(sourceObj, map.sourceField)
      ? sourceObj[map.sourceField]
      : undefined;

    if (
      (rawVal === undefined || rawVal === null || rawVal === '') &&
      map.required &&
      !map.defaultValue
    ) {
      missingRequired.push(map.sourceField);
      continue;
    }

    const chosen =
      rawVal !== undefined && rawVal !== null && rawVal !== '' ? rawVal : map.defaultValue;

    if (map.valueType === 'number') {
      const n = Number(chosen);
      transformed[map.destinationField] = Number.isFinite(n) ? n : 0;
    } else if (map.valueType === 'boolean') {
      transformed[map.destinationField] =
        chosen === true || String(chosen).toLowerCase() === 'true';
    } else {
      const strVal = String(chosen);
      transformed[map.destinationField] = ENUM_STATUS_NORMALIZER[strVal.toUpperCase()] ?? strVal;
    }
  }

  return {
    valid: missingRequired.length === 0,
    missingRequiredFields: missingRequired,
    transformedRecord: transformed,
  };
}
