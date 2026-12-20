"""Provider-agnostic TTS adapter aliases cleanly separating domain from ElevenLabs."""

from app.ai.speech.base import BaseTTSProvider, TTSSynthesisResult

__all__ = ["BaseTTSProvider", "TTSSynthesisResult"]
