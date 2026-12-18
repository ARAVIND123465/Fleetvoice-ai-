import { useMemo } from 'react';
import { calculateSLAStatus, DEFAULT_REFERENCE_NOW_MS } from '@/services/mockIncident.service';
import { useIncidentsStore } from '@/stores/incidents.store';
import type { Incident, SLAStatus } from '@/types/incident.types';

export function useSLAStatus(
  incident: Incident | undefined,
  referenceNowMs: number = DEFAULT_REFERENCE_NOW_MS,
): SLAStatus | null {
  const policies = useIncidentsStore((s) => s.slaPolicies);

  return useMemo(() => {
    if (!incident) return null;
    return calculateSLAStatus(incident, policies, referenceNowMs);
  }, [incident, policies, referenceNowMs]);
}
