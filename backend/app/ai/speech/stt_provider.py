"""Provider-agnostic STT adapter aliases cleanly separating domain from ElevenLabs."""

from app.ai.speech.base import BaseSTTProvider, STTResult, STTWordTimestamp

__all__ = ["BaseSTTProvider", "STTResult", "STTWordTimestamp"]
