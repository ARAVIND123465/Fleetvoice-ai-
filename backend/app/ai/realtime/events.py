"""Typed application-level WebSocket event protocol & compact binary audio framing."""

import json
import struct
import time
from typing import Annotated, Any, Literal

from pydantic import BaseModel, Field, TypeAdapter, ValidationError

BINARY_AUDIO_MAGIC = b"FVA1"
_AUDIO_HEADER_STRUCT = struct.Struct("!4sII")
MAX_CONTROL_EVENT_BYTES = 16 * 1024


def pack_audio_frame(*, audio_stream_id: int, chunk_seq: int, audio_bytes: bytes) -> bytes:
    """Prefix streaming audio chunk cleanly with stream ownership & sequence metadata."""
    header = _AUDIO_HEADER_STRUCT.pack(BINARY_AUDIO_MAGIC, audio_stream_id, chunk_seq)
    return header + audio_bytes


def unpack_audio_frame(frame: bytes) -> tuple[int, int, bytes]:
    """Decode framed binary audio chunk into (audio_stream_id, chunk_seq, payload)."""
    if len(frame) < _AUDIO_HEADER_STRUCT.size:
        raise ValueError("Binary audio frame is shorter than 12-byte FVA1 header.")
    magic, audio_stream_id, chunk_seq = _AUDIO_HEADER_STRUCT.unpack_from(frame, 0)
    if magic != BINARY_AUDIO_MAGIC:
        raise ValueError("Invalid binary audio frame magic header.")
    return audio_stream_id, chunk_seq, frame[_AUDIO_HEADER_STRUCT.size :]


# --- Client -> Server Control Events ---


class SessionStartEvent(BaseModel):
    type: Literal["session.start"]
    language: str | None = Field(default=None, max_length=32)
    voice_profile: str | None = Field(default=None, max_length=64)
    session_id: str | None = Field(default=None, min_length=8, max_length=128)


class SessionConfigureEvent(BaseModel):
    type: Literal["session.configure"]
    language: str | None = Field(default=None, max_length=32)
    voice_profile: str | None = Field(default=None, max_length=64)


class LanguageSelectEvent(BaseModel):
    type: Literal["language.select"]
    language: str = Field(..., min_length=2, max_length=32)
    confirm: bool = True


class LanguageAutoDetectEvent(BaseModel):
    type: Literal["language.auto_detect"]
    enabled: bool = True
    preferred_language: str | None = Field(default=None, max_length=32)


class MicrophoneMuteEvent(BaseModel):
    type: Literal["microphone.mute"]
    muted: bool


class TurnCommitEvent(BaseModel):
    type: Literal["turn.commit"]
    turn_id: str | None = Field(default=None, max_length=64)


class AssistantInterruptEvent(BaseModel):
    type: Literal["assistant.interrupt"]
    turn_id: str | None = Field(default=None, max_length=64)


class SessionResetEvent(BaseModel):
    type: Literal["session.reset"]


class SessionEndEvent(BaseModel):
    type: Literal["session.end"]


class PingEvent(BaseModel):
    type: Literal["ping"]
    ts: float | None = None


ClientRealtimeEvent = Annotated[
    SessionStartEvent
    | SessionConfigureEvent
    | LanguageSelectEvent
    | LanguageAutoDetectEvent
    | MicrophoneMuteEvent
    | TurnCommitEvent
    | AssistantInterruptEvent
    | SessionResetEvent
    | SessionEndEvent
    | PingEvent,
    Field(discriminator="type"),
]

_CLIENT_EVENT_ADAPTER: TypeAdapter[ClientRealtimeEvent] = TypeAdapter(ClientRealtimeEvent)


def parse_client_event(
    raw_text: str, *, max_bytes: int = MAX_CONTROL_EVENT_BYTES
) -> ClientRealtimeEvent:
    """Validate incoming client WebSocket JSON event strictly rejecting untrusted inputs."""
    encoded = raw_text.encode("utf-8", errors="ignore")
    if len(encoded) > max_bytes:
        raise ValueError(f"Control event exceeds {max_bytes} byte maximum.")
    if "\x00" in raw_text:
        raise ValueError("Control event contains unsupported null bytes.")
    try:
        parsed = json.loads(raw_text)
    except json.JSONDecodeError as exc:
        raise ValueError("Malformed JSON WebSocket event.") from exc
    if not isinstance(parsed, dict):
        raise ValueError("WebSocket event payload must be a JSON object.")
    try:
        return _CLIENT_EVENT_ADAPTER.validate_python(parsed)
    except ValidationError as exc:
        raise ValueError("Unsupported or invalid WebSocket event schema.") from exc


def build_server_event(
    event_type: str,
    *,
    session_id: str,
    seq: int,
    turn_id: str | None = None,
    **data: Any,
) -> dict[str, Any]:
    """Build normalized server -> client JSON event clearly distinct from provider raw messages."""
    payload: dict[str, Any] = {
        "type": event_type,
        "session_id": session_id,
        "seq": seq,
        "timestamp_ms": round(time.time() * 1000),
    }
    if turn_id is not None:
        payload["turn_id"] = turn_id
    payload.update(data)
    return payload
