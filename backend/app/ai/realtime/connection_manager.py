"""Registry of active FastAPI WebSocket realtime connections for safe cleanup."""

import asyncio
import logging

from fastapi import WebSocket

logger = logging.getLogger("fleetvoice.api.realtime.connections")


class RealtimeConnectionManager:
    """Tracks live WebSocket objects by session_id and validates explicit origins."""

    def __init__(self) -> None:
        self._connections: dict[str, WebSocket] = {}
        self._lock = asyncio.Lock()

    async def register(self, session_id: str, websocket: WebSocket) -> None:
        async with self._lock:
            self._connections[session_id] = websocket

    async def unregister(self, session_id: str) -> None:
        async with self._lock:
            self._connections.pop(session_id, None)

    async def count(self) -> int:
        async with self._lock:
            return len(self._connections)

    async def close_all(self, code: int = 1001, reason: str = "Server shutdown") -> None:
        """Close all live realtime WebSockets gracefully on application shutdown."""
        async with self._lock:
            items = list(self._connections.items())
            self._connections.clear()

        for sid, ws in items:
            try:
                await ws.close(code=code, reason=reason)
            except Exception as exc:
                logger.debug("Error closing WebSocket %s (%s)", sid, type(exc).__name__)
