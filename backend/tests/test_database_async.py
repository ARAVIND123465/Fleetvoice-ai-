"""Tests for Phase 3 Task 01: Async SQLAlchemy 2.x, AsyncPG URLs, and /health/database."""

import asyncio

from fastapi.testclient import TestClient
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from app.core.config import Settings
from app.db.async_session import (
    async_session_scope,
    build_async_engine,
    dispose_async_db_engine,
)
from app.db.health import check_async_database_health
from app.main import create_app


def test_async_database_url_construction_and_rewriting() -> None:
    s1 = Settings(
        _env_file=None,  # type: ignore[call-arg]
        POSTGRES_USER="fleetvoice_user",
        POSTGRES_PASSWORD="p@ss:word#2026",
        POSTGRES_HOST="localhost",
        POSTGRES_PORT=5433,
        POSTGRES_DB="fleetvoice_db",
    )
    url = s1.async_sqlalchemy_database_url
    assert not isinstance(url, str)
    rendered = url.render_as_string(hide_password=False)
    assert rendered.startswith("postgresql+asyncpg://fleetvoice_user:")
    assert "@localhost:5433/fleetvoice_db" in rendered

    s2 = Settings(
        _env_file=None,  # type: ignore[call-arg]
        DATABASE_URL="postgresql://user:pass@localhost:5432/testdb",
    )
    assert (
        s2.async_sqlalchemy_database_url == "postgresql+asyncpg://user:pass@localhost:5432/testdb"
    )

    s3 = Settings(
        _env_file=None,  # type: ignore[call-arg]
        DATABASE_URL="sqlite+pysqlite:///:memory:",
    )
    assert s3.async_sqlalchemy_database_url == "sqlite+aiosqlite:///:memory:"


def test_async_session_scope_commit_and_rollback() -> None:
    asyncio.run(_test_async_session_scope_commit_and_rollback())


async def _test_async_session_scope_commit_and_rollback() -> None:
    settings = Settings(
        _env_file=None,  # type: ignore[call-arg]
        DATABASE_ENABLED=True,
        DATABASE_URL="sqlite+aiosqlite:///:memory:",
    )
    engine = build_async_engine(settings)
    async with engine.begin() as conn:
        await conn.execute(text("CREATE TABLE items (id INTEGER PRIMARY KEY, name TEXT NOT NULL)"))

    factory = async_sessionmaker(
        bind=engine,
        class_=AsyncSession,
        autoflush=False,
        expire_on_commit=False,
    )

    async with async_session_scope(factory) as session:
        await session.execute(text("INSERT INTO items (id, name) VALUES (1, 'committed')"))

    try:
        async with async_session_scope(factory) as session:
            await session.execute(text("INSERT INTO items (id, name) VALUES (2, 'rolled_back')"))
            raise RuntimeError("Simulated async failure")
    except RuntimeError:
        pass

    async with engine.connect() as conn:
        res = await conn.execute(text("SELECT id, name FROM items ORDER BY id"))
        rows = res.fetchall()
    assert rows == [(1, "committed")]
    await engine.dispose()


def test_async_health_endpoint_disabled_unavailable_and_healthy() -> None:
    # 1. Disabled by default -> HTTP 200 status="disabled" and AI endpoints still work
    disabled_app = create_app(
        Settings(
            _env_file=None,  # type: ignore[call-arg]
            DATABASE_ENABLED=False,
            APP_ENV="test",
        )
    )
    with TestClient(disabled_app) as client:
        res = client.get("/api/v1/health/database")
        assert res.status_code == 200
        body = res.json()
        assert body["status"] == "disabled"
        assert body["connected"] is False
        assert body["latency_ms"] is None
        assert "timestamp" in body

        # Existing AI endpoint compatibility when DB is disabled
        cap = client.get("/api/v1/ai/agents/capabilities")
        assert cap.status_code == 200

    # 2. Enabled + unreachable PostgreSQL -> HTTP 503 without leaking password
    unavail_app = create_app(
        Settings(
            _env_file=None,  # type: ignore[call-arg]
            DATABASE_ENABLED=True,
            POSTGRES_PASSWORD="super-secret-pg-password",
            POSTGRES_PORT=59998,
            DB_CONNECT_TIMEOUT=1,
            APP_ENV="test",
        )
    )
    with TestClient(unavail_app) as client:
        res = client.get("/api/v1/health/database")
        assert res.status_code == 503
        body = res.json()
        assert body["status"] == "unavailable"
        assert body["connected"] is False
        assert "super-secret-pg-password" not in res.text

    # 3. Enabled + healthy async database (aiosqlite in-memory integration test)
    healthy_app = create_app(
        Settings(
            _env_file=None,  # type: ignore[call-arg]
            DATABASE_ENABLED=True,
            DATABASE_URL="sqlite+aiosqlite:///:memory:",
            APP_ENV="test",
        )
    )
    with TestClient(healthy_app) as client:
        res = client.get("/api/v1/health/database")
        assert res.status_code == 200
        body = res.json()
        assert body["status"] == "healthy"
        assert body["connected"] is True
        assert isinstance(body["latency_ms"], float)
        assert body["latency_ms"] >= 0.0

    # Direct helper check ensures clean teardown
    asyncio.run(_direct_health_and_dispose())


async def _direct_health_and_dispose() -> None:
    cfg = Settings(
        _env_file=None,  # type: ignore[call-arg]
        DATABASE_ENABLED=True,
        DATABASE_URL="sqlite+aiosqlite:///:memory:",
    )
    engine = build_async_engine(cfg)
    result = await check_async_database_health(cfg, custom_engine=engine)
    assert result.status == "healthy"
    assert result.connected is True
    await engine.dispose()
    await dispose_async_db_engine()
