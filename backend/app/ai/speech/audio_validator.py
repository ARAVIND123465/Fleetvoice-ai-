"""Validated audio ingestion, header/content verification, duration checks, and cleanup."""

import logging
import shutil
import tempfile
import wave
from dataclasses import dataclass
from pathlib import Path

import av

from app.core.exceptions import (
    AudioDurationExceededError,
    AudioTooLargeError,
    EmptyAudioError,
    InvalidAudioError,
    UnsupportedAudioFormatError,
)

logger = logging.getLogger("fleetvoice.api.speech.validator")

# Enabled formats supported reliably via container magic bytes + PyAV inspection
ENABLED_AUDIO_FORMATS: dict[str, dict[str, tuple[str, ...]]] = {
    "wav": {
        "mime_types": ("audio/wav", "audio/wave", "audio/x-wav", "audio/vnd.wave"),
        "av_formats": ("wav",),
        "extensions": (".wav",),
    },
    "mp3": {
        "mime_types": ("audio/mpeg", "audio/mp3"),
        "av_formats": ("mp3",),
        "extensions": (".mp3",),
    },
    "webm": {
        "mime_types": ("audio/webm", "video/webm"),
        "av_formats": ("matroska,webm", "webm"),
        "extensions": (".webm",),
    },
    "ogg": {
        "mime_types": ("audio/ogg", "application/ogg", "audio/opus"),
        "av_formats": ("ogg",),
        "extensions": (".ogg", ".oga", ".opus"),
    },
    "m4a": {
        "mime_types": ("audio/mp4", "audio/x-m4a", "audio/m4a", "audio/aac"),
        "av_formats": ("mov,mp4,m4a,3gp,3g2,mj2", "mp4", "m4a", "aac"),
        "extensions": (".m4a",),
    },
    "flac": {
        "mime_types": ("audio/flac", "audio/x-flac"),
        "av_formats": ("flac",),
        "extensions": (".flac",),
    },
}

_ALLOWED_MIME_TYPES: set[str] = {
    mime for spec in ENABLED_AUDIO_FORMATS.values() for mime in spec["mime_types"]
}


@dataclass(frozen=True)
class ValidatedAudioFile:
    """Result of strict audio validation without persisting audio beyond request handling."""

    format_name: str
    content_type: str
    safe_filename: str
    size_bytes: int
    duration_seconds: float
    payload: bytes


def _detect_magic_format(header: bytes) -> str | None:
    """Inspect leading magic bytes without trusting file extensions."""
    if len(header) >= 12 and header[:4] == b"RIFF" and header[8:12] == b"WAVE":
        return "wav"
    if len(header) >= 4 and header[:4] == b"OggS":
        return "ogg"
    if len(header) >= 4 and header[:4] == b"fLaC":
        return "flac"
    if len(header) >= 4 and header[:4] == b"\x1a\x45\xdf\xa3":
        return "webm"
    if len(header) >= 8 and header[4:8] == b"ftyp":
        return "m4a"
    if len(header) >= 3 and (
        header[:3] == b"ID3" or (header[0] == 0xFF and (header[1] & 0xE0) == 0xE0)
    ):
        return "mp3"
    return None


def _probe_duration_with_pyav(temp_path: Path, expected_format: str) -> float:
    """Open uploaded file inside PyAV to confirm playable audio stream and exact duration."""
    expected_av_names = ENABLED_AUDIO_FORMATS[expected_format]["av_formats"]

    try:
        with av.open(str(temp_path), mode="r") as container:
            fmt_name = (container.format.name or "").lower()
            if not any(token in fmt_name or fmt_name in token for token in expected_av_names):
                raise InvalidAudioError("Audio container signature does not match file content.")

            audio_streams = container.streams.audio
            if not audio_streams:
                raise InvalidAudioError("Uploaded file contains no valid audio stream.")

            stream = audio_streams[0]
            duration_sec: float | None = None

            if container.duration and container.duration > 0:
                duration_sec = float(container.duration / av.time_base)
            elif stream.duration and stream.time_base:
                duration_sec = float(stream.duration * stream.time_base)

            if duration_sec is None or duration_sec <= 0:
                # Decode packet durations cleanly (common for browser-recorded WebM chunks)
                last_pts_end = 0.0
                for packet in container.demux(stream):
                    if packet.dts is None and packet.pts is None:
                        continue
                    tb = float(packet.time_base or stream.time_base or 0.001)
                    if packet.pts is not None:
                        pts_end = float(packet.pts + (packet.duration or 0)) * tb
                        last_pts_end = max(last_pts_end, pts_end)
                if last_pts_end > 0:
                    duration_sec = last_pts_end

            if expected_format == "wav" and (duration_sec is None or duration_sec <= 0):
                with wave.open(str(temp_path), "rb") as wf:
                    frames = wf.getnframes()
                    rate = wf.getframerate()
                    if rate > 0 and frames > 0:
                        duration_sec = frames / float(rate)

            if duration_sec is None or duration_sec <= 0:
                raise InvalidAudioError("Unable to determine valid audio playback duration.")

            return round(duration_sec, 3)

    except InvalidAudioError:
        raise
    except av.FFmpegError as exc:
        logger.warning("PyAV rejected corrupted audio file (%s)", type(exc).__name__)
        raise InvalidAudioError("Audio file is corrupted or unreadable.") from exc
    except wave.Error as exc:
        raise InvalidAudioError("WAV header is corrupted or unsupported.") from exc


def validate_audio_bytes(
    *,
    raw_bytes: bytes,
    filename: str | None,
    content_type: str | None,
    max_size_mb: int,
    max_duration_seconds: int,
) -> ValidatedAudioFile:
    """Validate audio size, MIME type, magic bytes, codec stream, and duration safely."""
    size_bytes = len(raw_bytes)
    if size_bytes == 0:
        raise EmptyAudioError()

    max_bytes = max_size_mb * 1024 * 1024
    if size_bytes > max_bytes:
        raise AudioTooLargeError(max_size_mb)

    declared_mime = (content_type or "").split(";")[0].strip().lower()
    if declared_mime and declared_mime not in _ALLOWED_MIME_TYPES:
        raise UnsupportedAudioFormatError()

    detected_format = _detect_magic_format(raw_bytes[:64])
    if detected_format is None or detected_format not in ENABLED_AUDIO_FORMATS:
        raise UnsupportedAudioFormatError(
            "Unrecognized or unsupported audio file content. "
            "Supported: WAV, MP3, WebM, OGG, M4A, FLAC."
        )

    allowed_mimes_for_fmt = ENABLED_AUDIO_FORMATS[detected_format]["mime_types"]
    if declared_mime and declared_mime not in allowed_mimes_for_fmt:
        raise InvalidAudioError(
            f"Declared Content-Type '{declared_mime}' does not match "
            f"{detected_format.upper()} file bytes."
        )

    ext = ENABLED_AUDIO_FORMATS[detected_format]["extensions"][0]
    safe_base = Path(filename or f"audio{ext}").name
    safe_filename = safe_base if safe_base.lower().endswith(ext) else f"upload{ext}"

    temp_dir = Path(tempfile.mkdtemp(prefix="fv_stt_"))
    temp_path = temp_dir / f"sample{ext}"
    try:
        temp_path.write_bytes(raw_bytes)
        duration_seconds = _probe_duration_with_pyav(temp_path, detected_format)
    finally:
        shutil.rmtree(temp_dir, ignore_errors=True)

    if duration_seconds > float(max_duration_seconds):
        raise AudioDurationExceededError(max_duration_seconds)

    canonical_mime = declared_mime or allowed_mimes_for_fmt[0]
    return ValidatedAudioFile(
        format_name=detected_format,
        content_type=canonical_mime,
        safe_filename=safe_filename,
        size_bytes=size_bytes,
        duration_seconds=duration_seconds,
        payload=raw_bytes,
    )
