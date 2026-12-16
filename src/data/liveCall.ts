export type LanguageCode = 'en' | 'ta' | 'hi' | 'kn';

export interface LanguageOption {
  code: LanguageCode;
  label: string;
}

export interface ChatTurn {
  id: string;
  speaker: 'agent' | 'driver';
  textKey: string;
}

export const LANGUAGE_OPTIONS: ReadonlyArray<LanguageOption> = [
  { code: 'en', label: 'English' },
  { code: 'ta', label: 'தமிழ் (Tamil)' },
  { code: 'hi', label: 'हिन्दी (Hindi)' },
  { code: 'kn', label: 'ಕನ್ನಡ (Kannada)' },
];

export const SIMULATED_CALL_TURNS: ReadonlyArray<ChatTurn> = [
  { id: 't1', speaker: 'agent', textKey: 'call.messages.m1' },
  { id: 't2', speaker: 'driver', textKey: 'call.messages.m2' },
  { id: 't3', speaker: 'agent', textKey: 'call.messages.m3' },
];

export const SIMULATED_OUTCOMES: ReadonlyArray<{ id: string; label: string }> = [
  { id: 'verification', label: 'Driver & shipment SHP-4812 verified' },
  { id: 'depot', label: 'Breakdown reported & Salem depot notified' },
  { id: 'eta', label: 'Revised delivery ETA sent to customer' },
  { id: 'approval', label: 'Dispatcher notified & recovery approved' },
];
