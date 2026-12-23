"""Lightweight async SELECT 1 database health check with latency measurement."""

import logging
import time
from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Literal

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncEngine

from app.core.config import Settings
from app.db.async_session import build_async_engine

logger = logging.getLogger("fleetvoice.api.db.health")


@dataclass(frozen=True)
class DatabaseHealthCheckResult:
    """Sanitized result of an async database health check (never exposes credentials)."""

    status: Literal["healthy", "disabled", "unavailable"]
    database: Literal["postgresql"]
    connected: bool
    latency_ms: float | None
    timestamp: str


def _utc_now_iso() -> str:
    return datetime.now(UTC).isoformat().replace("+00:00", "Z")


async def check_async_database_health(
    settings: Settings,
    *,
    custom_engine: AsyncEngine | None = None,
) -> DatabaseHealthCheckResult:
    """Measure async SELECT 1 latency, separating disabled vs unavailable states."""
    timestamp = _utc_now_iso()
    if not settings.DATABASE_ENABLED and custom_engine is None:
        return DatabaseHealthCheckResult(
            status="disabled",
            database="postgresql",
            connected=False,
            latency_ms=None,
            timestamp=timestamp,
        )

    owns_engine = custom_engine is None
    engine = custom_engine or build_async_engine(settings)
    start = time.perf_counter()
    try:
        async with engine.connect() as conn:
            await conn.execute(text("SELECT 1"))
        latency_ms = round((time.perf_counter() - start) * 1000.0, 2)
        return DatabaseHealthCheckResult(
            status="healthy",
            database="postgresql",
            connected=True,
            latency_ms=latency_ms,
            timestamp=timestamp,
        )
    except Exception as exc:
        logger.warning("Async PostgreSQL health probe failed (%s)", type(exc).__name__)
        return DatabaseHealthCheckResult(
            status="unavailable",
            database="postgresql",
            connected=False,
            latency_ms=None,
            timestamp=timestamp,
        )
    finally:
        if owns_engine:
            await engine.dispose()
