/// <reference types="vite/client" />

/**
 * Centralized frontend runtime configuration.
 * Phase 1 runs strictly in client-side simulation mode with no real backend connectivity.
 */
export interface FrontendRuntimeConfig {
  readonly appName: string;
  readonly isSimulationMode: boolean;
  readonly apiBaseUrl: string;
  readonly publicSiteUrl: string;
}

export const FRONTEND_ENV: FrontendRuntimeConfig = Object.freeze({
  appName: import.meta.env.VITE_APP_NAME || 'FleetVoice AI',
  isSimulationMode: import.meta.env.VITE_SIMULATION_MODE !== 'false',
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || '',
  publicSiteUrl: import.meta.env.VITE_PUBLIC_SITE_URL || 'https://fleetvoice.example.com',
});
