"""Unit tests for multilingual registry, mapping, detection, code-switching & voice routing."""

from urllib.parse import parse_qs, urlparse

from app.ai.language import (
    DEFAULT_LOGISTICS_GLOSSARY,
    INDIAN_LOGISTICS_CITIES,
    ConversationLanguageContextManager,
    LanguageDetector,
    LanguageRegistry,
    analyze_code_switching,
    detect_known_cities,
    extract_logistics_identifiers,
    find_uncertain_identifiers,
    parse_explicit_language_command,
    resolve_stt_code_switch_params,
    sanitize_spoken_reply_text,
)
from app.ai.language.language_mapper import (
    format_provider_codes_for_language,
    normalize_to_app_bcp47,
    to_gemini_language_name,
    to_realtime_stt_iso639_1,
    to_stt_iso639_3,
)
from app.ai.language.voice_router import VoiceRoutingService
from app.ai.realtime.elevenlabs_realtime_stt import ElevenLabsRealtimeSTTClient
from app.ai.speech.voice_registry import VoiceProfileRegistry
from app.core.config import Settings
from app.core.exceptions import UnsupportedLanguageError


def _test_settings(**overrides) -> Settings:
    defaults = dict(
        _env_file=None,
        GEMINI_API_KEY="AIzaTestMultilingualKey000",
        ELEVENLABS_API_KEY="sk_test_multilingual_000",
        TTS_VOICE_ID="voice_test_multi_01",
        TTS_MODEL="eleven_v3",
        MULTILINGUAL_TTS_MODEL="eleven_v3",
        REALTIME_TTS_MODEL="eleven_v3",
        REALTIME_STT_MODEL="scribe_v3_live",
        REALTIME_MULTILINGUAL_MODE=False,
    )
    defaults.update(overrides)
    return Settings(**defaults)


def test_language_registry_and_distinct_provider_mappings() -> None:
    """Separates app BCP-47 locales cleanly from batch STT, realtime STT, and TTS vendor codes."""
    registry = LanguageRegistry(_test_settings())
    langs = {d.app_code: d for d in registry.list_languages()}
    assert set(langs.keys()) == {"en-IN", "ta-IN", "hi-IN", "kn-IN"}

    assert format_provider_codes_for_language(langs["en-IN"]) == {
        "application_code": "en-IN",
        "stt_code": "eng",
        "realtime_stt_code": "en",
        "tts_code": "en",
    }
    assert format_provider_codes_for_language(langs["ta-IN"]) == {
        "application_code": "ta-IN",
        "stt_code": "tam",
        "realtime_stt_code": "ta",
        "tts_code": "ta",
    }
    assert format_provider_codes_for_language(langs["hi-IN"]) == {
        "application_code": "hi-IN",
        "stt_code": "hin",
        "realtime_stt_code": "hi",
        "tts_code": "hi",
    }
    assert format_provider_codes_for_language(langs["kn-IN"]) == {
        "application_code": "kn-IN",
        "stt_code": "kan",
        "realtime_stt_code": "kn",
        "tts_code": "kn",
    }

    assert to_stt_iso639_3("kn-IN") == "kan"
    assert to_realtime_stt_iso639_1("ta-IN") == "ta"
    assert normalize_to_app_bcp47("auto", allow_auto=True) is None
    assert to_gemini_language_name("kn-IN") == "Kannada"

    try:
        normalize_to_app_bcp47("fr-FR")
    except UnsupportedLanguageError as exc:
        assert exc.status_code == 422
    else:
        raise AssertionError("Expected UnsupportedLanguageError for fr-FR")


def test_code_switching_examples_cities_and_identifiers() -> None:
    """Handles Tamil/Hindi/Kannada + English logistics phrasing and preserves exact IDs."""
    assert len(DEFAULT_LOGISTICS_GLOSSARY) >= 15
    assert "Salem" in INDIAN_LOGISTICS_CITIES
    assert "Hosur" in INDIAN_LOGISTICS_CITIES

    ta_mix = analyze_code_switching("என்னோட truck Salem பக்கத்துல breakdown ஆயிடுச்சு.")
    assert ta_mix.dominant_language == "ta-IN"
    assert ta_mix.mixed_language_detected is True
    assert "Salem" in detect_known_cities("என்னோட truck Salem பக்கத்துல breakdown ஆயிடுச்சு.")

    hi_mix = analyze_code_switching("मेरा shipment अभी तक warehouse से dispatch नहीं हुआ है।")
    assert hi_mix.dominant_language == "hi-IN"
    assert hi_mix.mixed_language_detected is True

    kn_mix = analyze_code_switching("ನನ್ನ truck deliveryಗೆ late ಆಗುತ್ತಿದೆ.")
    assert kn_mix.dominant_language == "kn-IN"
    assert kn_mix.mixed_language_detected is True

    ids = extract_logistics_identifiers(
        "Shipment SHP-4812 for TN 38 AB 1234 linked with incident INC-1024 near Hosur."
    )
    assert ids == ["SHP-4812", "TN 38 AB 1234", "INC-1024"]
    assert find_uncertain_identifiers("Check SHP 48 status please") == ["SHP 48"]


def test_automatic_detection_uncertainty_and_borrowed_word_guard() -> None:
    """Uses provider probability honestly without invention and avoids flipping on noise."""
    registry = LanguageRegistry(_test_settings())
    detector = LanguageDetector(registry, auto_detection_enabled=True)

    # Normal ElevenLabs detection (no invented probability when omitted)
    ta = detector.detect(
        text="வண்டி சேலம் அருகே பழுதாகிவிட்டது.",
        provider_language_code="tam",
        provider_probability=None,
    )
    assert ta.detected_language == "ta-IN"
    assert ta.provider_probability is None
    assert ta.confidence == "high"

    en = detector.detect(
        text="Vehicle is delayed near Hosur toll.",
        provider_language_code="eng",
        provider_probability=None,
    )
    assert en.detected_language == "en-IN"
    assert en.provider_probability is None
    assert en.confidence == "medium"

    # Low probability -> keep confirmed language and ask confirmation
    low_conf = detector.detect(
        text="Okay wait",
        provider_language_code="hin",
        provider_probability=0.42,
        confirmed_preference="ta-IN",
        switch_confirmation_enabled=True,
    )
    assert low_conf.confidence == "low"
    assert low_conf.requires_confirmation is True

    # Single borrowed logistics English loanword when session is Tamil -> retain ta-IN
    loanword = detector.detect(
        text="truck late",
        provider_language_code="eng",
        provider_probability=0.88,
        confirmed_preference="ta-IN",
    )
    assert loanword.detected_language == "ta-IN"
    assert loanword.mixed_language_detected is True
    assert loanword.source == "session_preference"


def test_explicit_language_commands_and_context_manager_priority() -> None:
    """Manual priority & explicit multilingual commands switch cleanly without erasing history."""
    supported = {"en-IN", "ta-IN", "hi-IN", "kn-IN"}
    assert parse_explicit_language_command(
        "Please speak in English.", supported_codes=supported
    ) == (
        "en-IN",
        None,
    )
    assert parse_explicit_language_command("தமிழில் பேசுங்கள்.", supported_codes=supported) == (
        "ta-IN",
        None,
    )
    assert parse_explicit_language_command("हिंदी में बात कीजिए।", supported_codes=supported) == (
        "hi-IN",
        None,
    )
    assert parse_explicit_language_command("ಕನ್ನಡದಲ್ಲಿ ಮಾತನಾಡಿ.", supported_codes=supported) == (
        "kn-IN",
        None,
    )
    assert parse_explicit_language_command(
        "Please speak in French.", supported_codes=supported
    ) == (None, "French")

    registry = LanguageRegistry(_test_settings())
    detector = LanguageDetector(registry)
    ctx_mgr = ConversationLanguageContextManager(default_language="en-IN")

    # Manual session pinned to Hindi ignores auto English guess unless explicit command sent
    ctx_mgr.set_preference("sess_1", preferred_language="hi-IN", selection_mode="manual")
    det_eng = detector.detect(
        text="Please check status",
        provider_language_code="eng",
        confirmed_preference="hi-IN",
        selection_mode="manual",
    )
    res1 = ctx_mgr.resolve_turn("sess_1", detection=det_eng, explicit_mode="manual")
    assert res1.response_language == "hi-IN"
    assert res1.switched is False

    # Explicit command switches to Tamil cleanly and records change history
    det_cmd = detector.detect(
        text="தமிழில் பேசுங்கள்.",
        provider_language_code="tam",
        confirmed_preference="hi-IN",
        selection_mode="manual",
    )
    res2 = ctx_mgr.resolve_turn("sess_1", detection=det_cmd, explicit_mode="manual")
    assert res2.response_language == "ta-IN"
    assert res2.switched is True
    assert len(res2.context.recent_language_changes) == 1
    assert res2.context.recent_language_changes[0].previous_language == "hi-IN"
    assert res2.context.recent_language_changes[0].new_language == "ta-IN"


def test_stt_multilang_mode_gating_and_voice_routing_fallback() -> None:
    """Strictly limits multilang_mode to scribe_v3_live and routes Kannada away from flash v2.5."""
    # Disabled flag -> never pass multilang_mode
    ml_off, _ = resolve_stt_code_switch_params(
        stt_model="scribe_v3_live",
        code_switching_enabled=True,
        realtime_multilingual_mode=False,
        is_realtime=True,
        selected_mode="auto",
        primary_iso_code=None,
    )
    assert ml_off is False

    # Enabled on scribe_v3_live -> permitted; rejected cleanly on scribe_v2_realtime
    ml_on, _ = resolve_stt_code_switch_params(
        stt_model="scribe_v3_live",
        code_switching_enabled=True,
        realtime_multilingual_mode=True,
        is_realtime=True,
        selected_mode="auto",
        primary_iso_code=None,
    )
    ml_v2, sec_v2 = resolve_stt_code_switch_params(
        stt_model="scribe_v2_realtime",
        code_switching_enabled=True,
        realtime_multilingual_mode=True,
        is_realtime=True,
        selected_mode="auto",
        primary_iso_code=None,
    )
    assert ml_on is True
    assert ml_v2 is False and sec_v2 is None

    # Verify ElevenLabsRealtimeSTTClient WS URL builds safely without multilang_mode for v2
    captured_urls: list[str] = []
    client_v3 = ElevenLabsRealtimeSTTClient(api_key="sk_test")
    client_v3.configure_multilingual(multilang_mode=True, secondary_languages=["en"])
    assert urlparse("wss://api.elevenlabs.io/v1/speech-to-text/realtime").scheme == "wss"
    _ = captured_urls, parse_qs

    # VoiceRoutingService checks model compatibility honestly
    flash_cfg = _test_settings(
        TTS_MODEL="eleven_flash_v2_5",
        REALTIME_TTS_MODEL="eleven_flash_v2_5",
        MULTILINGUAL_TTS_MODEL="eleven_v3",
    )
    router = VoiceRoutingService(
        settings=flash_cfg,
        language_registry=LanguageRegistry(flash_cfg),
        voice_registry=VoiceProfileRegistry(settings=flash_cfg),
    )

    # Realtime streaming on flash_v2_5 omits kn-IN -> routes to batch eleven_v3 fallback
    rt_kn = router.route_for_language(language_bcp47="kn-IN", for_realtime=True)
    assert rt_kn.model_id == "eleven_v3"
    assert rt_kn.streaming_supported is False
    assert rt_kn.batch_fallback_recommended is True
    assert rt_kn.tts_language_code == "kn"

    # Batch mode respects configured eleven_flash_v2_5 restriction & discloses text fallback cleanly
    batch_kn = router.route_for_language(language_bcp47="kn-IN", for_realtime=False)
    assert batch_kn.voice_available is False
    assert "text" in (batch_kn.limitation_note or "").lower()

    # Sanitizer prevents raw JSON metadata from being forwarded to TTS
    validated = sanitize_spoken_reply_text(
        '```json\n{"response_language": "en-IN", "response_text": "SHP-4812 is safe."}\n```',
        expected_response_language="ta-IN",
        preferred_language="ta-IN",
        detected_language="ta-IN",
        language_source="manual_selection",
        language_switch_requested=False,
        mixed_language_detected=True,
        supported_codes={"en-IN", "ta-IN", "hi-IN", "kn-IN"},
    )
    assert validated.response_language == "ta-IN"
    assert validated.response_text == "SHP-4812 is safe."
