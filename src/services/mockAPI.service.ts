import { MOCK_HTTP_PRESET_OUTPUTS } from '@/data/apiResponses.mock';
import type { APIRequest, APIResponse } from '@/types/apiConnector.types';
import { redactSensitiveFieldsJson } from './mockIntegration.service';

export function executeSimulatedApiRequest(request: APIRequest): APIResponse {
  // Frontend guarantee: NEVER issue real HTTP/fetch requests to arbitrary user URLs.
  try {
    if (request.headersJson.trim()) JSON.parse(request.headersJson);
    if (request.bodyJson.trim() && request.method !== 'GET') JSON.parse(request.bodyJson);
  } catch (err) {
    return {
      requestId: request.id,
      statusCode: 400,
      statusLabel: '400 Invalid request',
      simulatedLatencyMs: 25,
      validationError: err instanceof Error ? err.message : 'Invalid JSON payload.',
      bodyJson: JSON.stringify(
        {
          ok: false,
          error: 'CLIENT_JSON_VALIDATION',
          message: 'Fix malformed JSON headers or request body before running simulation.',
        },
        null,
        2,
      ),
      isSimulated: true,
    };
  }

  const preset = MOCK_HTTP_PRESET_OUTPUTS[request.scenarioPreset];
  const enrichedBody = {
    ...preset.body,
    simulatedMethod: request.method,
    simulatedPath: request.endpointPath,
    redactedHeaders: redactSensitiveFieldsJson(request.headersJson),
  };

  return {
    requestId: request.id,
    statusCode: preset.code,
    statusLabel: request.scenarioPreset,
    simulatedLatencyMs: preset.latencyMs,
    bodyJson: JSON.stringify(enrichedBody, null, 2),
    isSimulated: true,
  };
}
