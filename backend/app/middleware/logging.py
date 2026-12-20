"""ASGI structured request lifecycle logging middleware."""

import logging
import time

from starlette.types import ASGIApp, Message, Receive, Scope, Send

logger = logging.getLogger("fleetvoice.api.access")


class RequestLoggingMiddleware:
    """Logs HTTP method, path, response status, duration_ms, and request_id safely."""

    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        start = time.perf_counter()
        status_code = 500
        method = str(scope.get("method", "GET"))
        path = str(scope.get("path", "/"))

        async def send_wrapper(message: Message) -> None:
            nonlocal status_code
            if message["type"] == "http.response.start":
                status_code = int(message["status"])
            await send(message)

        try:
            await self.app(scope, receive, send_wrapper)
        finally:
            duration_ms = round((time.perf_counter() - start) * 1000, 2)
            req_id = scope.get("state", {}).get("request_id", "-")
            logger.info(
                "HTTP request processed",
                extra={
                    "request_id": req_id,
                    "method": method,
                    "path": path,
                    "status_code": status_code,
                    "duration_ms": duration_ms,
                },
            )
