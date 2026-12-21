import { createContext, useContext } from 'react';

export interface PublicVoiceDemoContextValue {
  openDemo: (scenarioId?: string) => void;
  closeDemo: () => void;
}

export const PublicVoiceDemoContext = createContext<PublicVoiceDemoContextValue>({
  openDemo: () => undefined,
  closeDemo: () => undefined,
});

export function usePublicVoiceDemoTrigger(): PublicVoiceDemoContextValue {
  return useContext(PublicVoiceDemoContext);
}
