"""Voice Activity Detection timing guards, speech latency metrics & filler filtering."""

import re
import time
from dataclasses import dataclass

_NON_LEXICAL_RE = re.compile(r"^[\s\.,!?;:\-_'\"`~\[\](){}<>…]+$")
_TAG_NOISE_RE = re.compile(r"^(?:\[[^\]]{1,24}\]|\([^)]{1,24}\))$")


def is_empty_or_non_speech(transcript: str) -> bool:
    """Return True if transcript holds only silence markers, filler punctuation, or noise."""
    cleaned = transcript.strip()
    if not cleaned:
        return True
    if _NON_LEXICAL_RE.match(cleaned):
        return True
    if _TAG_NOISE_RE.match(cleaned):
        return True
    # Must contain at least one alphanumeric / Indic script character
    return not any(ch.isalnum() for ch in cleaned)


@dataclass
class VADTurnMetrics:
    """Monotonic server-side speech & VAD detection measurements for a single turn."""

    speech_started_at: float | None = None
    first_partial_at: float | None = None
    last_partial_at: float | None = None
    last_partial_text: str = ""
    committed_at: float | None = None

    def first_partial_latency_ms(self) -> int | None:
        if self.speech_started_at is None or self.first_partial_at is None:
            return None
        return max(1, round((self.first_partial_at - self.speech_started_at) * 1000))

    def end_of_speech_delay_ms(self) -> int | None:
        anchor = self.last_partial_at or self.speech_started_at
        if anchor is None or self.committed_at is None:
            return None
        return max(1, round((self.committed_at - anchor) * 1000))

    def final_transcript_latency_ms(self) -> int | None:
        if self.speech_started_at is None or self.committed_at is None:
            return None
        return max(1, round((self.committed_at - self.speech_started_at) * 1000))


class RealtimeVADMonitor:
    """Coordinates monotonic turn limits cleanly alongside ElevenLabs primary VAD commits.

    ElevenLabs VAD (`commit_strategy="vad"`, default `vad_silence_threshold_secs=1.5`) acts
    as the single commit authority for speech pauses so vehicle plates and shipment IDs
    are not prematurely cut off by competing local detectors. This monitor strictly enforces
    session/turn safety caps (`max_turn_seconds`, `idle_timeout_seconds`, `max_session_seconds`)
    and captures monotonic latency telemetry.
    """

    def __init__(
        self,
        *,
        silence_threshold_seconds: float = 1.5,
        max_turn_seconds: int = 30,
        idle_timeout_seconds: int = 15,
        max_session_seconds: int = 120,
    ) -> None:
        self._silence_threshold_seconds = silence_threshold_seconds
        self._max_turn_seconds = max_turn_seconds
        self._idle_timeout_seconds = idle_timeout_seconds
        self._max_session_seconds = max_session_seconds

        now = time.monotonic()
        self._session_started_at = now
        self._listening_started_at = now
        self._metrics = VADTurnMetrics()

    @property
    def silence_threshold_seconds(self) -> float:
        return self._silence_threshold_seconds

    def reset_for_next_turn(self) -> None:
        """Reset turn-scoped timers once assistant finishes or turn resets."""
        self._listening_started_at = time.monotonic()
        self._metrics = VADTurnMetrics()

    def on_user_audio_received(self) -> None:
        """Track audio activity timestamp cleanly without triggering false speech starts."""
        # Do not set speech_started_at on background noise alone; wait for partial speech
        # or track audio elapsed safely.

    def on_partial_transcript(self, text: str) -> bool:
        """Record partial transcript signal; returns True on initial speech onset for turn."""
        now = time.monotonic()
        cleaned = text.strip()
        if not cleaned:
            return False

        started_now = self._metrics.speech_started_at is None
        if started_now:
            self._metrics.speech_started_at = now
            self._metrics.first_partial_at = now

        if cleaned != self._metrics.last_partial_text:
            self._metrics.last_partial_text = cleaned
            self._metrics.last_partial_at = now

        return started_now

    def on_committed(self) -> VADTurnMetrics:
        """Finalize VAD timing snapshot for committed transcript."""
        now = time.monotonic()
        if self._metrics.speech_started_at is None:
            self._metrics.speech_started_at = now
        self._metrics.committed_at = now
        return self._metrics

    def evaluate_timeouts(self, *, is_speaking: bool) -> str | None:
        """Check whether session cap, max speaking turn duration, or idle timeout fired."""
        now = time.monotonic()
        if (now - self._session_started_at) >= self._max_session_seconds:
            return "session_max_duration"

        if is_speaking and self._metrics.speech_started_at is not None:
            if (now - self._metrics.speech_started_at) >= self._max_turn_seconds:
                return "max_turn_commit"
        elif (
            not is_speaking
            and self._metrics.speech_started_at is None
            and (now - self._listening_started_at) >= self._idle_timeout_seconds
        ):
            return "idle_timeout"

        return None
