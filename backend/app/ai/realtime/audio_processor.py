"""Bounded realtime PCM16 binary audio validation and backpressure queue."""

import asyncio
from dataclasses import dataclass

MAX_BINARY_AUDIO_FRAME_BYTES = 32 * 1024


@dataclass(frozen=True)
class AudioFrameStats:
    """Validated PCM frame size and exact calculated duration."""

    size_bytes: int
    duration_seconds: float


class AudioBufferBackpressureError(Exception):
    """Raised cleanly when client audio streaming outpaces bounded server buffers."""


class InvalidRealtimeAudioFrameError(Exception):
    """Raised cleanly when incoming WebSocket binary audio fails PCM16 invariants."""


class RealtimeAudioProcessor:
    """Enforces PCM16 mono sizing, bounded buffering, and clean queue drain/reset."""

    def __init__(
        self,
        *,
        sample_rate: int = 16000,
        channels: int = 1,
        max_buffer_bytes: int = 512 * 1024,
        max_queue_items: int = 48,
    ) -> None:
        self._sample_rate = sample_rate
        self._channels = channels
        self._bytes_per_second = sample_rate * channels * 2  # 16-bit signed LE PCM
        self._max_buffer_bytes = max_buffer_bytes
        self._queue: asyncio.Queue[bytes] = asyncio.Queue(maxsize=max_queue_items)
        self._buffered_bytes = 0
        self._closed = False

    @property
    def buffered_bytes(self) -> int:
        return self._buffered_bytes

    def validate_frame(self, frame: bytes) -> AudioFrameStats:
        """Verify incoming binary frame matches configured 16-bit signed PCM boundaries."""
        size = len(frame)
        if size == 0:
            raise InvalidRealtimeAudioFrameError("Empty binary audio frame.")
        if size > MAX_BINARY_AUDIO_FRAME_BYTES:
            raise InvalidRealtimeAudioFrameError(
                f"Binary audio frame exceeds {MAX_BINARY_AUDIO_FRAME_BYTES} byte limit."
            )
        if size % (2 * self._channels) != 0:
            raise InvalidRealtimeAudioFrameError(
                "Binary PCM16 audio frame length must align on 2-byte sample boundaries."
            )
        duration = size / float(self._bytes_per_second)
        return AudioFrameStats(size_bytes=size, duration_seconds=duration)

    def enqueue_frame(self, frame: bytes) -> AudioFrameStats:
        """Validate and push PCM16 frame onto bounded queue without unbounded memory growth."""
        if self._closed:
            raise AudioBufferBackpressureError("Audio stream processor is closed.")

        stats = self.validate_frame(frame)
        if self._buffered_bytes + stats.size_bytes > self._max_buffer_bytes or self._queue.full():
            raise AudioBufferBackpressureError(
                "Audio buffer backpressure exceeded; slow down or reconnect session."
            )

        self._queue.put_nowait(frame)
        self._buffered_bytes += stats.size_bytes
        return stats

    async def get_next_frame(self) -> bytes:
        """Await next queued PCM16 chunk and decrement tracked buffer byte counter."""
        frame = await self._queue.get()
        self._buffered_bytes = max(0, self._buffered_bytes - len(frame))
        return frame

    def clear_pending(self) -> None:
        """Flush buffered audio chunks cleanly during mute, interrupt, or session reset."""
        while not self._queue.empty():
            try:
                frame = self._queue.get_nowait()
                self._buffered_bytes = max(0, self._buffered_bytes - len(frame))
            except asyncio.QueueEmpty:
                break

    def close(self) -> None:
        """Clear pending buffers and prevent further frame queuing."""
        self._closed = True
        self.clear_pending()
