import { lazy, type ReactNode, Suspense, useCallback, useState } from 'react';
import { PublicVoiceDemoContext } from './usePublicVoiceDemoTrigger';

const LazyVoiceDemoDialog = lazy(() =>
  import('@/features/public-voice-demo').then((mod) => ({ default: mod.VoiceDemoDialog })),
);

export function PublicVoiceDemoProvider({ children }: { children: ReactNode }): JSX.Element {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [hasOpened, setHasOpened] = useState<boolean>(false);
  const [scenarioId, setScenarioId] = useState<string | undefined>(undefined);

  const openDemo = useCallback((nextScenarioId?: string): void => {
    setScenarioId(nextScenarioId);
    setHasOpened(true);
    setIsOpen(true);
  }, []);

  const closeDemo = useCallback((): void => {
    setIsOpen(false);
  }, []);

  return (
    <PublicVoiceDemoContext.Provider value={{ openDemo, closeDemo }}>
      {children}
      {hasOpened ? (
        <Suspense fallback={null}>
          <LazyVoiceDemoDialog
            open={isOpen}
            onOpenChange={(nextOpen) => {
              setIsOpen(nextOpen);
            }}
            initialScenarioId={scenarioId}
          />
        </Suspense>
      ) : null}
    </PublicVoiceDemoContext.Provider>
  );
}
