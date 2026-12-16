import { useEffect } from 'react';

export function useDocumentTitle(title: string): void {
  useEffect(() => {
    document.title = title
      ? `${title} — FleetVoice AI`
      : 'FleetVoice AI — Voice AI for Logistics Operations';
  }, [title]);
}
