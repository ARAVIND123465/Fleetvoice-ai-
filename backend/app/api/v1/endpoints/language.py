"""Multilingual language capability & session language preference API endpoints."""

from fastapi import APIRouter, Depends, Request, status

from app.ai.language.base import LanguageMode
from app.ai.language.language_mapper import (
    format_provider_codes_for_language,
    normalize_to_app_bcp47,
)
from app.ai.language.language_registry import LanguageRegistry
from app.ai.language.voice_router import VoiceRoutingService
from app.ai.llm.service import LogisticsChatService, get_chat_service
from app.ai.speech.voice_registry import VoiceProfileRegistry
from app.core.config import Settings, get_settings
from app.core.exceptions import AppAPIError, ResourceNotFoundError, UnsupportedLanguageError
from app.schemas.common import ErrorEnvelope
from app.schemas.language import (
    LanguageCapabilitySchema,
    LanguageProviderCodesSchema,
    LanguagesListResponse,
    UpdateSessionLanguageRequest,
    UpdateSessionLanguageResponse,
)

router = APIRouter(prefix="/ai", tags=["AI Multilingual"])


def _resolve_settings(request: Request) -> Settings:
    app_settings = getattr(request.app.state, "settings", None)
    return app_settings if isinstance(app_settings, Settings) else get_settings()


@router.get(
    "/languages",
    response_model=LanguagesListResponse,
    summary="List supported application languages, provider codes, and verified voice capabilities",
)
def get_supported_languages(
    request: Request,
    chat_service: LogisticsChatService = Depends(get_chat_service),  # noqa: B008
) -> LanguagesListResponse:
    """Return LanguageRegistry entries separating application tags from vendor language codes."""
    settings = _resolve_settings(request)
    registry: LanguageRegistry = chat_service.language_registry

    items: list[LanguageCapabilitySchema] = []
    for defn in registry.list_languages():
        codes = format_provider_codes_for_language(defn)
        items.append(
            LanguageCapabilitySchema(
                code=defn.app_code,
                display_name=defn.display_name,
                native_name=defn.native_name,
                llm_name=defn.llm_name,
                provider_codes=LanguageProviderCodesSchema(
                    application_code=codes["application_code"],
                    stt_code=codes["stt_code"],
                    realtime_stt_code=codes["realtime_stt_code"],
                    tts_code=codes["tts_code"],
                ),
                supported_stt_models=list(defn.supported_stt_models),
                supported_tts_models=list(defn.supported_tts_models),
                voice_profiles=list(defn.voice_profiles),
                availability_status=defn.availability_status,
                fallback_behavior=defn.fallback_behavior,
                unicode_script=defn.unicode_script,
            )
        )

    return LanguagesListResponse(
        default_language=registry.default_language,
        auto_language_detection=settings.AUTO_LANGUAGE_DETECTION,
        code_switching_enabled=settings.CODE_SWITCHING_ENABLED,
        language_switch_confirmation=settings.LANGUAGE_SWITCH_CONFIRMATION,
        realtime_multilingual_mode=registry.supports_stt_multilang_mode(),
        stt_model=settings.STT_MODEL,
        realtime_stt_model=settings.REALTIME_STT_MODEL,
        tts_model=settings.TTS_MODEL,
        multilingual_tts_model=settings.MULTILINGUAL_TTS_MODEL,
        languages=items,
    )


@router.patch(
    "/sessions/{session_id}/language",
    response_model=UpdateSessionLanguageResponse,
    summary="Update language preference for an active authorized conversation session",
    responses={
        404: {"model": ErrorEnvelope, "description": "Active session not found or expired"},
        422: {"model": ErrorEnvelope, "description": "Unsupported language requested"},
    },
)
def patch_session_language(
    session_id: str,
    payload: UpdateSessionLanguageRequest,
    request: Request,
    chat_service: LogisticsChatService = Depends(get_chat_service),  # noqa: B008
) -> UpdateSessionLanguageResponse:
    """Update active session language preference without erasing conversation context.

    Requires caller to present an active cryptographically random session_id stored
    in this backend process; arbitrary unknown or expired session IDs are rejected (404).
    """
    settings = _resolve_settings(request)
    registry = chat_service.language_registry

    # Enforce active-session possession (prevents arbitrary modification of unrelated sessions)
    if (
        not chat_service.memory_store.has_session(session_id)
        and chat_service.language_context.get(session_id) is None
    ):
        raise ResourceNotFoundError(
            "Conversation session was not found or has expired; start a session first."
        )

    cleaned_req = payload.preferred_language.strip()
    if cleaned_req.lower() == "auto":
        mode: LanguageMode = "auto"
        existing = chat_service.language_context.get(session_id)
        target_lang = (
            existing.last_confirmed_language if existing is not None else registry.default_language
        )
    else:
        try:
            target_lang = normalize_to_app_bcp47(cleaned_req, allow_auto=False) or ""
        except UnsupportedLanguageError as exc:
            raise AppAPIError(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                code="UNSUPPORTED_LANGUAGE",
                message=exc.message,
            ) from exc
        if not registry.is_supported(target_lang):
            raise UnsupportedLanguageError(cleaned_req)
        mode = payload.mode or "manual"

    chat_service.language_context.set_preference(
        session_id,
        preferred_language=target_lang,
        selection_mode=mode,
        source="manual_selection",
        reason="session_language_endpoint_update",
    )

    tts_service = getattr(request.app.state, "tts_service", None)
    voice_registry = (
        tts_service.voice_registry
        if tts_service is not None and hasattr(tts_service, "voice_registry")
        else VoiceProfileRegistry(
            settings=settings, ttl_seconds=settings.TTS_VOICE_CACHE_TTL_SECONDS
        )
    )
    voice_router = VoiceRoutingService(
        settings=settings,
        language_registry=registry,
        voice_registry=voice_registry,
    )
    route = voice_router.route_for_language(
        language_bcp47=target_lang,
        voice_profile=payload.voice_profile,
        for_realtime=False,
    )

    return UpdateSessionLanguageResponse(
        session_id=session_id,
        preferred_language=target_lang,
        language_mode=mode,
        supported=True,
        voice_available=route.voice_available,
        tts_model=route.model_id,
        streaming_supported=route.streaming_supported,
        limitation_note=route.limitation_note,
    )
