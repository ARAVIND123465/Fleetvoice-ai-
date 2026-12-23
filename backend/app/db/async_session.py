"""Async SQLAlchemy 2.x + AsyncPG engine, pooling, session factory, and transactions."""

import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)

from app.core.config import Settings, get_settings
from app.core.exceptions import DatabaseConnectionError

logger = logging.getLogger("fleetvoice.api.db.async")

_async_engine: AsyncEngine | None = None
_async_session_factory: async_sessionmaker[AsyncSession] | None = None


def build_async_engine(settings: Settings) -> AsyncEngine:
    """Create a configured async SQLAlchemy 2.x engine (AsyncPG or aiosqlite)."""
    db_url = settings.async_sqlalchemy_database_url
    url_str = db_url if isinstance(db_url, str) else db_url.render_as_string(hide_password=True)

    if url_str.startswith("sqlite"):
        return create_async_engine(
            db_url,
            echo=settings.DATABASE_ECHO,
        )

    return create_async_engine(
        db_url,
        echo=settings.DATABASE_ECHO,
        pool_size=settings.DATABASE_POOL_SIZE,
        max_overflow=settings.DATABASE_MAX_OVERFLOW,
        pool_timeout=settings.DATABASE_POOL_TIMEOUT,
        pool_recycle=settings.DB_POOL_RECYCLE,
        pool_pre_ping=True,
        connect_args={"timeout": settings.DB_CONNECT_TIMEOUT},
    )


def init_async_db_engine(settings: Settings | None = None) -> AsyncEngine | None:
    """Initialize global async engine lazily only when DATABASE_ENABLED is true."""
    global _async_engine, _async_session_factory
    cfg = settings or get_settings()
    if not cfg.DATABASE_ENABLED:
        return None
    _async_engine = build_async_engine(cfg)
    _async_session_factory = async_sessionmaker(
        bind=_async_engine,
        class_=AsyncSession,
        autoflush=False,
        expire_on_commit=False,
    )
    return _async_engine


def get_async_engine() -> AsyncEngine:
    """Return initialized async engine or fail clearly when disabled/unavailable."""
    cfg = get_settings()
    if not cfg.DATABASE_ENABLED:
        raise DatabaseConnectionError("Database is disabled by configuration.")
    if _async_engine is None:
        init_async_db_engine(cfg)
    if _async_engine is None:
        raise DatabaseConnectionError("Async database engine could not be initialized.")
    return _async_engine


def get_async_session_factory() -> async_sessionmaker[AsyncSession]:
    """Return configured async session factory."""
    if _async_session_factory is None:
        get_async_engine()
    if _async_session_factory is None:
        raise DatabaseConnectionError("Async database session factory is unavailable.")
    return _async_session_factory


async def dispose_async_db_engine() -> None:
    """Dispose async connection pool cleanly during shutdown or test teardown."""
    global _async_engine, _async_session_factory
    if _async_engine is not None:
        await _async_engine.dispose()
    _async_engine = None
    _async_session_factory = None


@asynccontextmanager
async def async_session_scope(
    custom_factory: async_sessionmaker[AsyncSession] | None = None,
) -> AsyncIterator[AsyncSession]:
    """Async transactional context manager guaranteeing commit/rollback and cleanup."""
    factory = custom_factory or get_async_session_factory()
    async with factory() as session:
        try:
            yield session
            await session.commit()
        except SQLAlchemyError as exc:
            await session.rollback()
            logger.warning("Async database transaction error (%s)", type(exc).__name__)
            raise
        except Exception:
            await session.rollback()
            raise


async def get_async_db() -> AsyncIterator[AsyncSession]:
    """FastAPI dependency yielding an async SQLAlchemy session with rollback & cleanup."""
    factory = get_async_session_factory()
    async with factory() as session:
        try:
            yield session
        except SQLAlchemyError as exc:
            await session.rollback()
            logger.warning("Async database session failure (%s)", type(exc).__name__)
            raise DatabaseConnectionError() from exc
