"""Unit tests for VAD timing guards, TurnManager FSM, audio framing & backpressure."""

import asyncio
import json

import pytest

from app.ai.realtime.audio_processor import (
    AudioBufferBackpressureError,
    InvalidRealtimeAudioFrameError,
    RealtimeAudioProcessor,
)
from app.ai.realtime.events import (
    pack_audio_frame,
    parse_client_event,
    unpack_audio_frame,
)
from app.ai.realtime.turn_manager import TurnManager
from app.ai.realtime.voice_activity import RealtimeVADMonitor, is_empty_or_non_speech


def test_is_empty_or_non_speech_filtering() -> None:
    """Rejects whitespace, punctuation, and noise tags while keeping Indic & alphanumeric IDs."""
    assert is_empty_or_non_speech("") is True
    assert is_empty_or_non_speech("   ... !! ") is True
    assert is_empty_or_non_speech("[silence]") is True
    assert is_empty_or_non_speech("(background noise)") is True

    assert is_empty_or_non_speech("SHP-4812") is False
    assert is_empty_or_non_speech("சேலம்") is False
    assert is_empty_or_non_speech("TN 38 AB 1234 stopped.") is False


def test_vad_monitor_onset_latencies_and_timeouts() -> None:
    """Tracks monotonic partial/final latencies and max-turn / idle timeout signals cleanly."""
    vad = RealtimeVADMonitor(
        silence_threshold_seconds=1.5,
        max_turn_seconds=30,
        idle_timeout_seconds=15,
        max_session_seconds=120,
    )
    assert vad.on_partial_transcript("   ") is False
    assert vad.on_partial_transcript("Vehicle") is True
    assert vad.on_partial_transcript("Vehicle TN 38") is False

    metrics = vad.on_committed()
    assert metrics.first_partial_latency_ms() is not None
    assert metrics.end_of_speech_delay_ms() is not None
    assert metrics.final_transcript_latency_ms() is not None

    # Force immediate idle timeout check cleanly
    tiny_idle = RealtimeVADMonitor(idle_timeout_seconds=0)
    assert tiny_idle.evaluate_timeouts(is_speaking=False) == "idle_timeout"

    tiny_turn = RealtimeVADMonitor(max_turn_seconds=0)
    tiny_turn.on_partial_transcript("Long utterance")
    assert tiny_turn.evaluate_timeouts(is_speaking=True) == "max_turn_commit"


@pytest.mark.anyio
async def test_turn_manager_fsm_dedup_and_cancellation() -> None:
    """Enforces legal transitions, commit deduplication, single task cancellation, and turn IDs."""
    tm = TurnManager()
    assert tm.state == "idle"

    with pytest.raises(ValueError, match="Illegal realtime state transition"):
        tm.transition("assistant_speaking")

    tm.transition("connecting")
    tm.transition("listening")
    tm.transition("user_speaking")
    tm.transition("processing")

    # Dedup & single active generation guard
    turn1, stream1 = tm.reserve_generation()

    blocker = asyncio.Event()

    async def slow_job() -> None:
        await blocker.wait()

    task1 = asyncio.create_task(slow_job())
    tm.attach_generation_task(turn1, task1)

    assert tm.can_accept_commit("Hello dispatch") is False
    assert tm.is_generation_current(turn1, stream1) is True

    cancelled_turn = await tm.interrupt_active_generation()
    assert cancelled_turn == turn1
    assert task1.cancelled()
    assert tm.is_turn_cancelled(turn1) is True
    assert tm.is_generation_current(turn1, stream1) is False

    tm.transition("interrupted")
    turn2 = tm.begin_listening_turn()
    assert turn2 != turn1
    assert tm.state == "listening"

    # Prevent adjacent duplicate finalized utterances from re-triggering Gemini
    tm.mark_turn_committed_text("Checked tire pressure near Salem.")
    assert tm.can_accept_commit("  checked   TIRE pressure near salem. ") is False
    assert tm.can_accept_commit("Now parked off highway.") is True


@pytest.mark.anyio
async def test_audio_processor_validation_and_bounded_backpressure() -> None:
    """Enforces PCM16 even alignment, chunk sizing, duration calculation, and bounded queues."""
    proc = RealtimeAudioProcessor(
        sample_rate=16000,
        channels=1,
        max_buffer_bytes=6400,
        max_queue_items=4,
    )

    with pytest.raises(InvalidRealtimeAudioFrameError):
        proc.enqueue_frame(b"")

    with pytest.raises(InvalidRealtimeAudioFrameError):
        proc.enqueue_frame(b"\x01\x02\x03")  # Odd byte count invalid for PCM16

    with pytest.raises(InvalidRealtimeAudioFrameError):
        proc.enqueue_frame(b"\x00" * 40000)  # Exceeds 32KB per-frame cap

    # 3200 bytes = 1600 samples @ 16kHz = 0.1s
    s1 = proc.enqueue_frame(b"\x00\x01" * 1600)
    assert s1.duration_seconds == pytest.approx(0.1)
    assert proc.buffered_bytes == 3200

    proc.enqueue_frame(b"\x00\x01" * 1600)
    assert proc.buffered_bytes == 6400

    # Exceeds max_buffer_bytes (6400)
    with pytest.raises(AudioBufferBackpressureError):
        proc.enqueue_frame(b"\x00\x01" * 1600)

    popped = await proc.get_next_frame()
    assert len(popped) == 3200
    assert proc.buffered_bytes == 3200
    proc.clear_pending()
    assert proc.buffered_bytes == 0


def test_events_binary_framing_and_client_schema_validation() -> None:
    """Verifies FVA1 header pack/unpack round-trip and strict client event rejection."""
    payload = b"\x10\x20\x30\x40"
    packed = pack_audio_frame(audio_stream_id=7, chunk_seq=42, audio_bytes=payload)
    stream_id, chunk_seq, unpacked = unpack_audio_frame(packed)
    assert stream_id == 7
    assert chunk_seq == 42
    assert unpacked == payload

    with pytest.raises(ValueError, match="magic"):
        unpack_audio_frame(b"BAD1\x00\x00\x00\x01\x00\x00\x00\x00data")

    evt = parse_client_event(json.dumps({"type": "assistant.interrupt", "turn_id": "turn_0001"}))
    assert evt.type == "assistant.interrupt"

    with pytest.raises(ValueError, match="exceeds"):
        parse_client_event('{"type":"ping"}' + (" " * 20000))

    with pytest.raises(ValueError, match="Unsupported"):
        parse_client_event(json.dumps({"type": "unknown.command"}))


@pytest.fixture
def anyio_backend() -> str:
    return "asyncio"
