"""Validation and bounded Base64 encoding for ElevenLabs generated audio responses."""

import base64
import io
import logging
from dataclasses import dataclass

import av

from app.core.exceptions import GeneratedAudioTooLargeError, InvalidGeneratedAudioError

logger = logging.getLogger("fleetvoice.api.speech.audio_response")

_TEXT_ERROR_PREFIXES: tuple[bytes, ...] = (
    b"<!doctype",
    b"<html",
    b"{",
    b"<?xml",
)


@dataclass(frozen=True)
class ValidatedAudioOutput:
    """Verified synthesized audio bytes paired with MIME type and byte counts."""

    audio_bytes: bytes
    content_type: str
    output_format: str
    size_bytes: int


def validate_generated_audio(
    audio_bytes: bytes,
    *,
    output_format: str,
    content_type: str,
    max_bytes: int,
) -> ValidatedAudioOutput:
    """Confirm returned provider audio bytes are non-empty, within bounds, and playable."""
    if not audio_bytes:
        raise InvalidGeneratedAudioError()

    size_bytes = len(audio_bytes)
    if size_bytes > max_bytes:
        raise GeneratedAudioTooLargeError(max_bytes)

    leading_lower = audio_bytes[:32].lstrip().lower()
    if any(leading_lower.startswith(prefix) for prefix in _TEXT_ERROR_PREFIXES):
        raise InvalidGeneratedAudioError(
            "Provider returned textual error data instead of synthesized audio."
        )

    fmt = output_format.strip().lower()
    if fmt.startswith("mp3_"):
        has_mp3_magic = audio_bytes[:3] == b"ID3" or (
            len(audio_bytes) >= 2 and audio_bytes[0] == 0xFF and (audio_bytes[1] & 0xE0) == 0xE0
        )
        if not has_mp3_magic:
            raise InvalidGeneratedAudioError(
                "Generated MP3 payload lacks a valid MP3 frame header."
            )
        try:
            with av.open(io.BytesIO(audio_bytes), mode="r", format="mp3") as container:
                if not container.streams.audio:
                    raise InvalidGeneratedAudioError("Generated MP3 payload has no audio stream.")
        except av.FFmpegError as exc:
            logger.warning("PyAV rejected generated MP3 payload (%s)", type(exc).__name__)
            raise InvalidGeneratedAudioError("Generated MP3 audio could not be decoded.") from exc
    elif fmt.startswith("pcm_"):
        if size_bytes < 2 or size_bytes % 2 != 0:
            raise InvalidGeneratedAudioError("Generated 16-bit PCM payload has invalid alignment.")
    elif fmt.startswith("ulaw_") and size_bytes < 8:
        raise InvalidGeneratedAudioError("Generated u-law audio payload is truncated.")

    return ValidatedAudioOutput(
        audio_bytes=audio_bytes,
        content_type=content_type,
        output_format=output_format.strip(),
        size_bytes=size_bytes,
    )


def encode_audio_base64(audio_bytes: bytes) -> str:
    """Encode validated audio bytes to Base64 ASCII string for bounded JSON transport."""
    return base64.b64encode(audio_bytes).decode("ascii")
