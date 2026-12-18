import type { AuthenticationMethod } from './integration.types';

export type HTTPMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export type MockResponsePreset =
  | '200 Successful'
  | '201 Created'
  | '400 Invalid request'
  | '401 Unauthorized'
  | '403 Forbidden'
  | '404 Not found'
  | '429 Rate limited'
  | '500 Server error'
  | 'Timeout';

export interface APIEndpoint {
  id: string;
  name: string;
  method: HTTPMethod;
  path: string;
  description: string;
  headers: Array<{ key: string; value: string }>;
  queryParams: Array<{ key: string; value: string }>;
  pathParams: Array<{ key: string; value: string }>;
  sampleRequestBodyJson: string;
  expectedResponseSchemaJson: string;
  defaultPreset: MockResponsePreset;
}

export interface APIConnector {
  id: string;
  workspaceId: string;
  name: string;
  baseUrlPlaceholder: string;
  authMethod: AuthenticationMethod;
  timeoutMs: number;
  maxRetries: number;
  endpoints: APIEndpoint[];
  createdBy: string;
  lastUpdated: string;
}

export interface APIRequest {
  id: string;
  workspaceId: string;
  connectorId: string;
  method: HTTPMethod;
  endpointPath: string;
  headersJson: string;
  queryParamsText: string;
  bodyJson: string;
  scenarioPreset: MockResponsePreset;
  requestedAt: string;
}

export interface APIResponse {
  requestId: string;
  statusCode: number;
  statusLabel: MockResponsePreset;
  simulatedLatencyMs: number;
  bodyJson: string;
  validationError?: string;
  isSimulated: true;
}
