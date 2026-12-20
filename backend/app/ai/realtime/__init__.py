"""Real-time WebSocket voice streaming, VAD & interruption package exports."""

from app.ai.realtime.audio_processor import (
    AudioBufferBackpressureError,
    InvalidRealtimeAudioFrameError,
    RealtimeAudioProcessor,
)
from app.ai.realtime.connection_manager import RealtimeConnectionManager
from app.ai.realtime.conversation_pipeline import RealtimeConversationPipeline
from app.ai.realtime.elevenlabs_realtime_stt import (
    BaseRealtimeSTTClient,
    ElevenLabsRealtimeSTTClient,
    RealtimeSTTEvent,
)
from app.ai.realtime.events import (
    BINARY_AUDIO_MAGIC,
    build_server_event,
    pack_audio_frame,
    parse_client_event,
    unpack_audio_frame,
)
from app.ai.realtime.session import RealtimeSession
from app.ai.realtime.session_manager import (
    RealtimeSessionManager,
    build_realtime_session_manager,
    get_realtime_session_manager,
)
from app.ai.realtime.streaming_tts import (
    BaseStreamingTTSClient,
    ElevenLabsStreamingTTSClient,
    TTSStreamChunk,
)
from app.ai.realtime.turn_manager import TurnManager
from app.ai.realtime.usage_limiter import RealtimeUsageLimiter
from app.ai.realtime.voice_activity import RealtimeVADMonitor, is_empty_or_non_speech

__all__ = [
    "AudioBufferBackpressureError",
    "BINARY_AUDIO_MAGIC",
    "BaseRealtimeSTTClient",
    "BaseStreamingTTSClient",
    "ElevenLabsRealtimeSTTClient",
    "ElevenLabsStreamingTTSClient",
    "InvalidRealtimeAudioFrameError",
    "RealtimeAudioProcessor",
    "RealtimeConnectionManager",
    "RealtimeConversationPipeline",
    "RealtimeSTTEvent",
    "RealtimeSession",
    "RealtimeSessionManager",
    "RealtimeUsageLimiter",
    "RealtimeVADMonitor",
    "TTSStreamChunk",
    "TurnManager",
    "build_realtime_session_manager",
    "build_server_event",
    "get_realtime_session_manager",
    "is_empty_or_non_speech",
    "pack_audio_frame",
    "parse_client_event",
    "unpack_audio_frame",
]
