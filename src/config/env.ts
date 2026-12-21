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
  readonly liveVoiceLabEnabled: boolean;
  readonly realtimeVoiceEnabled: boolean;
  readonly publicVoiceDemoEnabled: boolean;
  readonly voiceMaxTurns: number;
}

const rawApiBase = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000').trim();
const parsedMaxTurns = Number.parseInt(import.meta.env.VITE_VOICE_MAX_TURNS || '20', 10);

export const FRONTEND_ENV: FrontendRuntimeConfig = Object.freeze({
  appName: import.meta.env.VITE_APP_NAME || 'FleetVoice AI',
  isSimulationMode: import.meta.env.VITE_SIMULATION_MODE !== 'false',
  apiBaseUrl: rawApiBase.replace(/\/+$/, ''),
  publicSiteUrl: import.meta.env.VITE_PUBLIC_SITE_URL || 'https://fleetvoice.example.com',
  liveVoiceLabEnabled: import.meta.env.DEV || import.meta.env.VITE_ENABLE_LIVE_VOICE_LAB === 'true',
  realtimeVoiceEnabled: import.meta.env.VITE_ENABLE_REALTIME_VOICE === 'true',
  publicVoiceDemoEnabled:
    import.meta.env.DEV || import.meta.env.VITE_ENABLE_PUBLIC_VOICE_DEMO === 'true',
  voiceMaxTurns: Number.isFinite(parsedMaxTurns) && parsedMaxTurns > 0 ? parsedMaxTurns : 20,
});
