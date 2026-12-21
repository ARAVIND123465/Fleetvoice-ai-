import { useCallback, useEffect, useState } from 'react';
import { fetchSupportedLanguages, updateSessionLanguage } from '../services/languageApi';
import type {
  DetectedLanguageConfidence,
  LanguageSelectionMode,
  LanguagesListApiResponse,
  MultilingualMetadataSnapshot,
  SelectableLanguageCode,
} from '../types/language.types';
import type { VoiceLanguageCode } from '../types/voice.types';
import { normalizeToSelectableLanguage } from '../utils/audio';

export interface UseConversationLanguageOptions {
  apiBaseUrl?: string;
  initialLanguage?: SelectableLanguageCode;
  autoLoadCatalog?: boolean;
}

export interface UseConversationLanguageReturn {
  selectedLanguage: SelectableLanguageCode;
  selectionMode: LanguageSelectionMode;
  activeResponseLanguage: VoiceLanguageCode;
  detectedLanguage: string | null;
  detectedConfidence: DetectedLanguageConfidence | null;
  detectedProbability: number | null;
  mixedLanguageDetected: boolean;
  confirmationRequired: boolean;
  unsupportedNotice: string | null;
  languageCatalog: LanguagesListApiResponse | null;
  refreshLanguages: (signal?: AbortSignal) => Promise<void>;
  selectLanguage: (
    next: SelectableLanguageCode,
    options?: { sessionId?: string | null; voiceProfile?: string },
  ) => Promise<void>;
  applyMetadata: (meta: MultilingualMetadataSnapshot | null | undefined) => void;
  applyDetectedEvent: (params: {
    detectedLanguage: string | null;
    confidence: DetectedLanguageConfidence;
    mixedLanguageDetected: boolean;
    probability: number | null;
  }) => void;
  applyLanguageChangedEvent: (params: {
    preferredLanguage: string;
    responseLanguage: string;
    mode: LanguageSelectionMode;
  }) => void;
  applyConfirmationRequired: (detectedLanguage: string | null) => void;
  applyUnsupportedNotice: (requestedLanguage: string, reason?: string) => void;
  clearNotices: () => void;
  resetLanguageState: () => void;
}

export function useConversationLanguage(
  options?: UseConversationLanguageOptions,
): UseConversationLanguageReturn {
  const apiBaseUrl = options?.apiBaseUrl;
  const initial = options?.initialLanguage ?? 'en-IN';

  const [selectedLanguage, setSelectedLanguage] = useState<SelectableLanguageCode>(initial);
  const [selectionMode, setSelectionMode] = useState<LanguageSelectionMode>(
    initial === 'auto' ? 'auto' : 'manual',
  );
  const [activeResponseLanguage, setActiveResponseLanguage] = useState<VoiceLanguageCode>(
    initial === 'auto' ? 'en-IN' : initial,
  );
  const [detectedLanguage, setDetectedLanguage] = useState<string | null>(null);
  const [detectedConfidence, setDetectedConfidence] = useState<DetectedLanguageConfidence | null>(
    null,
  );
  const [detectedProbability, setDetectedProbability] = useState<number | null>(null);
  const [mixedLanguageDetected, setMixedLanguageDetected] = useState<boolean>(false);
  const [confirmationRequired, setConfirmationRequired] = useState<boolean>(false);
  const [unsupportedNotice, setUnsupportedNotice] = useState<string | null>(null);
  const [languageCatalog, setLanguageCatalog] = useState<LanguagesListApiResponse | null>(null);

  const refreshLanguages = useCallback(
    async (signal?: AbortSignal): Promise<void> => {
      try {
        const catalog = await fetchSupportedLanguages({ baseUrl: apiBaseUrl, signal });
        if (catalog && Array.isArray(catalog.languages)) {
          setLanguageCatalog(catalog);
        }
      } catch {
        // Leave null when backend offline without failing initial mount
      }
    },
    [apiBaseUrl],
  );

  useEffect(() => {
    if (options?.autoLoadCatalog === false) return;
    void refreshLanguages();
  }, [options?.autoLoadCatalog, refreshLanguages]);

  const selectLanguage = useCallback(
    async (
      next: SelectableLanguageCode,
      params?: { sessionId?: string | null; voiceProfile?: string },
    ): Promise<void> => {
      const nextMode: LanguageSelectionMode = next === 'auto' ? 'auto' : 'manual';
      setSelectedLanguage(next);
      setSelectionMode(nextMode);
      setConfirmationRequired(false);
      setUnsupportedNotice(null);
      if (next !== 'auto') {
        setActiveResponseLanguage(next);
      }

      if (params?.sessionId) {
        try {
          const updated = await updateSessionLanguage({
            sessionId: params.sessionId,
            preferredLanguage: next,
            mode: nextMode,
            voiceProfile: params.voiceProfile,
            baseUrl: apiBaseUrl,
          });
          setActiveResponseLanguage(normalizeToSelectableLanguage(updated.preferred_language));
          if (!updated.voice_available && updated.limitation_note) {
            setUnsupportedNotice(updated.limitation_note);
          }
        } catch {
          // Session may be local-only or expired; client preference remains updated safely
        }
      }
    },
    [apiBaseUrl],
  );

  const applyMetadata = useCallback((meta: MultilingualMetadataSnapshot | null | undefined) => {
    if (!meta) return;
    if (meta.detected_language) {
      setDetectedLanguage(meta.detected_language);
    }
    setDetectedProbability(meta.detected_language_probability ?? null);
    setMixedLanguageDetected(Boolean(meta.mixed_language_detected));
    setConfirmationRequired(Boolean(meta.language_confirmation_required));
    if (meta.response_language) {
      const resolved = normalizeToSelectableLanguage(meta.response_language);
      setActiveResponseLanguage(resolved);
      if (meta.language_switch_requested) {
        setSelectedLanguage(resolved);
        setSelectionMode(meta.language_mode);
      }
    }
    if (meta.unsupported_language_requested) {
      setUnsupportedNotice(
        `Requested language "${meta.unsupported_language_requested}" is unsupported. Supported: English, Tamil, Hindi, Kannada.`,
      );
    } else if (meta.voice_limitation_note) {
      setUnsupportedNotice(meta.voice_limitation_note);
    } else {
      setUnsupportedNotice(null);
    }
  }, []);

  const applyDetectedEvent = useCallback(
    (params: {
      detectedLanguage: string | null;
      confidence: DetectedLanguageConfidence;
      mixedLanguageDetected: boolean;
      probability: number | null;
    }): void => {
      if (params.detectedLanguage) {
        setDetectedLanguage(params.detectedLanguage);
      }
      setDetectedConfidence(params.confidence);
      setMixedLanguageDetected(params.mixedLanguageDetected);
      setDetectedProbability(params.probability);
    },
    [],
  );

  const applyLanguageChangedEvent = useCallback(
    (params: {
      preferredLanguage: string;
      responseLanguage: string;
      mode: LanguageSelectionMode;
    }): void => {
      const resolved = normalizeToSelectableLanguage(params.responseLanguage);
      setActiveResponseLanguage(resolved);
      setSelectionMode(params.mode);
      setSelectedLanguage(params.mode === 'auto' ? 'auto' : resolved);
      setConfirmationRequired(false);
    },
    [],
  );

  const applyConfirmationRequired = useCallback((detectedLang: string | null): void => {
    if (detectedLang) setDetectedLanguage(detectedLang);
    setConfirmationRequired(true);
  }, []);

  const applyUnsupportedNotice = useCallback((requested: string, reason?: string): void => {
    setUnsupportedNotice(
      reason && reason !== 'unsupported_client_selection'
        ? `"${requested}" is currently unsupported (${reason}). Active language remains unchanged.`
        : `"${requested}" is unsupported. FleetVoice AI supports English, Tamil, Hindi, and Kannada.`,
    );
  }, []);

  const clearNotices = useCallback((): void => {
    setConfirmationRequired(false);
    setUnsupportedNotice(null);
  }, []);

  const resetLanguageState = useCallback((): void => {
    setDetectedLanguage(null);
    setDetectedConfidence(null);
    setDetectedProbability(null);
    setMixedLanguageDetected(false);
    setConfirmationRequired(false);
    setUnsupportedNotice(null);
  }, []);

  return {
    selectedLanguage,
    selectionMode,
    activeResponseLanguage,
    detectedLanguage,
    detectedConfidence,
    detectedProbability,
    mixedLanguageDetected,
    confirmationRequired,
    unsupportedNotice,
    languageCatalog,
    refreshLanguages,
    selectLanguage,
    applyMetadata,
    applyDetectedEvent,
    applyLanguageChangedEvent,
    applyConfirmationRequired,
    applyUnsupportedNotice,
    clearNotices,
    resetLanguageState,
  };
}
